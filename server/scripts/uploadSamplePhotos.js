import { readdir } from 'node:fs/promises';
import path from 'node:path';
import dotenv from 'dotenv';
import { v2 as cloudinary } from 'cloudinary';

dotenv.config();

const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  console.error('Set the three CLOUDINARY_ values in .env first.');
  process.exit(1);
}
cloudinary.config({ cloud_name: CLOUDINARY_CLOUD_NAME, api_key: CLOUDINARY_API_KEY, api_secret: CLOUDINARY_API_SECRET, secure: true });

const folder = 'public/images/products';
for (const file of await readdir(folder)) {
  const result = await cloudinary.uploader.upload(path.join(folder, file), { public_id: `bereproperty/products/${path.parse(file).name}`, overwrite: true, invalidate: true });
  console.log(result.public_id, result.secure_url);
}
