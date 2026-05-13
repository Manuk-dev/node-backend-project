import { Readable } from 'stream';
import csvParser from 'csv-parser';

export const parseCSV = <T>(buffer: Buffer): Promise<T[]> => {
  return new Promise<T[]>((resolve, reject) => {
    const results: T[] = [];

    const readableStream = Readable.from(buffer);

    readableStream
      .pipe(csvParser())
      .on('data', (data) => results.push(data as T))
      .on('end', () => resolve(results))
      .on('error', (err) => reject(err));
  });
};