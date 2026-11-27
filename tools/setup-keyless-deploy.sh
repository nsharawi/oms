#!/usr/bin/env bash
# One-time setup: lets GitHub Actions in nsharawi/oms deploy to Firebase
# without a stored key (Workload Identity Federation).
# Run in Google Cloud Shell, signed in as a project owner.
#
# Sources:
#   https://docs.cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines
#   https://firebase.google.com/docs/sql-connect/manage-services-and-databases
#     (deploy needs firebasedataconnect permissions + roles/cloudsql.admin)
set -euo pipefail

PROJECT_ID="paltech-oms-app"
REPO="nsharawi/oms"
REPO_ID="1474848241"          # permanent numeric id of nsharawi/oms
POOL_ID="github"
PROVIDER_ID="oms-repo"
SA_NAME="github-deployer"
SA_EMAIL="${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"

gcloud config set project "$PROJECT_ID"
PROJECT_NUMBER="$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')"

echo "1/5 Enable the APIs that federation needs"
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  cloudresourcemanager.googleapis.com

echo "2/5 Create the identity pool and the GitHub provider (only this repository, only the main branch)"
gcloud iam workload-identity-pools create "$POOL_ID" --location=global \
  --display-name="GitHub Actions" || true
gcloud iam workload-identity-pools providers create-oidc "$PROVIDER_ID" --location=global \
  --workload-identity-pool="$POOL_ID" --display-name="nsharawi/oms" \
  --issuer-uri="https://token.actions.githubusercontent.com/" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id,attribute.repository=assertion.repository,attribute.ref=assertion.ref" \
  --attribute-condition="assertion.repository_id=='${REPO_ID}' && assertion.ref=='refs/heads/main'" || true

echo "3/5 Create the deployer service account"
gcloud iam service-accounts create "$SA_NAME" --display-name="GitHub deployer (OMS)" || true

echo "4/5 Grant only the roles a deploy needs"
for ROLE in roles/firebasedataconnect.admin roles/cloudsql.admin roles/firebasehosting.admin \
            roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" --member="serviceAccount:${SA_EMAIL}" \
    --role="$ROLE" --condition=None --quiet >/dev/null
  echo "   granted $ROLE"
done

echo "5/5 Allow only this repository to act as the deployer"
gcloud iam service-accounts add-iam-policy-binding "$SA_EMAIL" --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL_ID}/attribute.repository_id/${REPO_ID}" \
  --quiet >/dev/null

echo
echo "Done. Add these two repository variables on GitHub (Settings > Secrets and variables > Actions > Variables):"
echo "  GCP_WIF_PROVIDER = projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL_ID}/providers/${PROVIDER_ID}"
echo "  GCP_DEPLOY_SA    = ${SA_EMAIL}"
