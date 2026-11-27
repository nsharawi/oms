export { initializeApp } from 'firebase/app';
export { getAuth, onAuthStateChanged, signOut, GoogleAuthProvider, OAuthProvider, signInWithPopup, sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink, signInWithEmailAndPassword, connectAuthEmulator, setPersistence, browserLocalPersistence } from 'firebase/auth';
export { getDataConnect, connectDataConnectEmulator, queryRef, mutationRef, executeQuery, executeMutation } from 'firebase/data-connect';
