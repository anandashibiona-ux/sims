/**
 * Builds Node.js Readable and Transform streams for CSV exports of student data.
 * Called by controllers/adminController.js to stream rows with formula escaping.
 */
const { Readable, Transform } = require('stream');

const CSV_COLUMNS = [
  'name',
  'email',
  'registrationNo',
  'department',
  'year',
  'phone',
  'isActive',
  'createdAt',
];

const FORMULA_PREFIX_REGEX = /^\s*[=+\-@\t\r]/;

/**
 * Neutralize CSV formula injection (=, +, -, @) and escape commas, quotes, and line breaks.
 */
function formatCsvCell(value) {
  let str;
  if (value === null || value === undefined) {
    str = '';
  } else if (value instanceof Date) {
    str = value.toISOString();
  } else {
    str = String(value);
  }

  if (FORMULA_PREFIX_REGEX.test(str)) {
    str = `'${str}`;
  }

  if (/[",\r\n]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

function recordToCsvRow(record) {
  return `${CSV_COLUMNS.map((col) => formatCsvCell(record[col])).join(',')}\r\n`;
}

/**
 * Create a Node.js object-mode Readable stream backed by a Mongoose cursor.
 */
function createCursorReadable(cursor) {
  let reading = false;
  let closed = false;

  return new Readable({
    objectMode: true,
    read() {
      if (reading || closed) return;
      reading = true;

      const pullNext = async () => {
        try {
          let keepPushing = true;
          while (keepPushing && !closed) {
            const doc = await cursor.next();
            if (closed) return;
            if (doc === null) {
              closed = true;
              this.push(null);
              return;
            }
            keepPushing = this.push(doc);
          }
        } catch (err) {
          if (!closed) {
            this.destroy(err);
          }
        } finally {
          reading = false;
        }
      };

      pullNext();
    },
    destroy(err, callback) {
      closed = true;
      if (typeof cursor.close === 'function') {
        Promise.resolve(cursor.close())
          .then(() => callback(err))
          .catch(() => callback(err));
      } else {
        callback(err);
      }
    },
  });
}

/**
 * Create a Transform stream converting student objects into CSV rows (with header).
 */
function createCsvTransformStream() {
  let headerWritten = false;
  const headerLine = `${CSV_COLUMNS.join(',')}\r\n`;

  return new Transform({
    writableObjectMode: true,
    readableObjectMode: false,
    transform(record, encoding, callback) {
      try {
        let chunk = '';
        if (!headerWritten) {
          chunk += headerLine;
          headerWritten = true;
        }
        chunk += recordToCsvRow(record);
        callback(null, chunk);
      } catch (err) {
        callback(err);
      }
    },
    flush(callback) {
      if (!headerWritten) {
        this.push(headerLine);
        headerWritten = true;
      }
      callback();
    },
  });
}

module.exports = {
  createCursorReadable,
  createCsvTransformStream,
};
