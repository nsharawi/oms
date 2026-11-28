/* File type detection from the bytes (never trust the browser's MIME type or the file name alone). */
const { isUtf8 } = require('buffer');

const MAX_BYTES = 20 * 1024 * 1024; // 20 MB per file (Cloud Functions requests are capped at 32 MB)

const TYPES = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  heic: 'image/heic',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  doc: 'application/msword',
  xls: 'application/vnd.ms-excel',
  ppt: 'application/vnd.ms-powerpoint',
  txt: 'text/plain',
  csv: 'text/csv',
};

function extOf(name) {
  const m = /\.([A-Za-z0-9]{1,5})$/.exec(String(name || ''));
  return m ? m[1].toLowerCase() : '';
}

/** Returns {type, ext} for an allowed file, or null. */
function sniff(buf, name) {
  if (!Buffer.isBuffer(buf) || buf.length < 4) return null;
  const ext = extOf(name);
  const s = (o, n) => buf.subarray(o, o + n).toString('latin1');
  const r = (e) => ({ type: TYPES[e], ext: e });
  const pdfAt = buf.subarray(0, 1024).indexOf('%PDF-');
  if (pdfAt === 0 || (pdfAt > 0 && pdfAt < 1024)) return r('pdf');
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return r('jpg');
  if (s(0, 8) === '\x89PNG\r\n\x1a\n') return r('png');
  if (s(0, 6) === 'GIF87a' || s(0, 6) === 'GIF89a') return r('gif');
  if (buf.length >= 12 && s(0, 4) === 'RIFF' && s(8, 4) === 'WEBP') return r('webp');
  if (buf.length >= 12 && s(4, 4) === 'ftyp' && ['heic', 'heix', 'hevc', 'heim', 'heis', 'mif1', 'msf1'].includes(s(8, 4))) return r('heic');
  // Office Open XML is a ZIP. Part names are stored uncompressed in the ZIP headers, so they can be found directly.
  if (buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) {
    if (buf.indexOf('vbaProject.bin') >= 0) return null; // macro-enabled documents are refused
    if (buf.indexOf('[Content_Types].xml') < 0) return null;
    if (buf.indexOf('word/') >= 0) return r('docx');
    if (buf.indexOf('xl/') >= 0) return r('xlsx');
    if (buf.indexOf('ppt/') >= 0) return r('pptx');
    return null;
  }
  // Legacy Office (OLE compound file): the container is the same for all three, so the extension decides.
  if (buf.length >= 8 && buf.readUInt32BE(0) === 0xd0cf11e0 && buf.readUInt32BE(4) === 0xa1b11ae1) {
    return ['doc', 'xls', 'ppt'].includes(ext) ? r(ext) : null;
  }
  if ((ext === 'txt' || ext === 'csv') && buf.indexOf(0) < 0 && isUtf8(buf)) return r(ext);
  return null;
}

/** Page count of a PDF: pdf-lib when it can parse the file, else a count of /Type /Page objects. */
async function pdfPages(buf) {
  try {
    const { PDFDocument } = require('pdf-lib');
    const doc = await PDFDocument.load(buf, { ignoreEncryption: true, updateMetadata: false });
    return doc.getPageCount();
  } catch (e) {
    const m = buf.toString('latin1').match(/\/Type\s*\/Page(?![a-zA-Z])/g);
    return m ? m.length : null;
  }
}

/** A safe display name: no path, no control characters, at most 200 characters, with the right extension. */
function cleanName(name, ext) {
  let n = String(name || '').replace(/^.*[\\/]/, '').replace(/[\u0000-\u001f\u007f<>:"|?*]/g, '').replace(/\s+/g, ' ').trim();
  if (!n) n = 'Document';
  if (extOf(n) !== ext && !(ext === 'jpg' && extOf(n) === 'jpeg')) n += '.' + ext;
  if (n.length > 200) n = n.slice(0, 195 - ext.length) + '….' + ext;
  return n;
}

module.exports = { MAX_BYTES, TYPES, sniff, pdfPages, cleanName, extOf };
