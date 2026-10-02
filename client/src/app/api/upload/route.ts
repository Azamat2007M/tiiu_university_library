import { NextRequest, NextResponse } from 'next/server';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { r2, R2_BUCKET_NAME, R2_PUBLIC_DOMAIN } from '../../../lib/r2';

// Разрешенные форматы для изображений (обложки и слайдер)
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/svg+xml'];

// Разрешенные форматы для книг (PDF, EPUB, DJVU, FB2 и т.д.)
const ALLOWED_BOOK_TYPES = [
  'application/pdf',
  'application/epub+zip',
  'application/x-mobipocket-ebook',
  'application/octet-stream',
  'application/x-pdf',
  'image/vnd.djvu',
];
const ALLOWED_BOOK_EXTENSIONS = ['pdf', 'epub', 'mobi', 'djvu', 'fb2'];

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;  // 10 MB для обложек
const MAX_BOOK_SIZE = 150 * 1024 * 1024; // 150 MB для книг

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string) || 'books'; // 'covers', 'books', 'slider'

    if (!file) {
      return NextResponse.json({ error: 'Файл не найден' }, { status: 400 });
    }

    const ext = (file.name.split('.').pop() || '').toLowerCase();

    // Проверка форматов в зависимости от назначения
    if (folder === 'books') {
      const isAllowedType = ALLOWED_BOOK_TYPES.includes(file.type) || ALLOWED_BOOK_EXTENSIONS.includes(ext);
      if (!isAllowedType) {
        return NextResponse.json(
          { error: 'Неподдерживаемый формат книги. Допустимы PDF, EPUB, MOBI, DJVU, FB2.' },
          { status: 400 }
        );
      }
      if (file.size > MAX_BOOK_SIZE) {
        return NextResponse.json(
          { error: 'Размер файла книги превышает допустимый лимит (150 МБ).' },
          { status: 400 }
        );
      }
    } else {
      // Для обложек (covers) и слайдера (slider)
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        return NextResponse.json(
          { error: 'Неподдерживаемый формат изображения. Загрузите JPEG, PNG, WEBP или GIF.' },
          { status: 400 }
        );
      }
      if (file.size > MAX_IMAGE_SIZE) {
        return NextResponse.json(
          { error: 'Размер изображения превышает допустимый лимит (10 МБ).' },
          { status: 400 }
        );
      }
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileKey = `${folder}/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${ext}`;

    // Подбираем правильный ContentType для R2
    let contentType = file.type;
    if (ext === 'pdf') contentType = 'application/pdf';
    else if (ext === 'epub') contentType = 'application/epub+zip';

    await r2.send(
      new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: fileKey,
        Body: buffer,
        ContentType: contentType || 'application/octet-stream',
      })
    );

    const baseUrl = R2_PUBLIC_DOMAIN.replace(/\/$/, '');
    const fileUrl = `${baseUrl}/${fileKey}`;

    return NextResponse.json({ url: fileUrl, key: fileKey });
  } catch (error: any) {
    console.error('R2 Upload Error:', error);
    return NextResponse.json(
      { error: 'Ошибка загрузки файла в Cloudflare R2: ' + (error.message || '') },
      { status: 500 }
    );
  }
}