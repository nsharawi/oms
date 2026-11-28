// pdf-lib 1.17.1 (pinned in package.json), bundled to web/vendor/pdf-lib.js and loaded only when a PDF is built
// (the scanner and the fax cover sheet). Kept out of vendor/firebase.js so normal page loads stay small.
export { PDFDocument, PageSizes, rgb, degrees } from 'pdf-lib';
