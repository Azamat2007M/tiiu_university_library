import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const fileUrl = searchParams.get('url');
  const fileName = searchParams.get('filename') || 'book.pdf';

  if (!fileUrl) {
    return NextResponse.json({ error: 'URL не указан' }, { status: 400 });
  }

  try {
    const response = await fetch(fileUrl);
    if (!response.ok) {
      return NextResponse.json({ error: 'Не удалось получить файл' }, { status: 500 });
    }

    const blob = await response.blob();
    const headers = new Headers();

    const encodedFilename = encodeURIComponent(fileName);
    headers.set('Content-Disposition', `attachment; filename="${encodedFilename}"; filename*=UTF-8''${encodedFilename}`);
    headers.set('Content-Type', response.headers.get('content-type') || 'application/pdf');

    return new NextResponse(blob, {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error('Download proxy error:', error);
    return NextResponse.json({ error: 'Ошибка при скачивании файла' }, { status: 500 });
  }
}