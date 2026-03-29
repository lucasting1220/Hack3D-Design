import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { jobDir } from '@/lib/storage';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const plotPath = path.join(jobDir(id), 'convergence.png');

  if (!fs.existsSync(plotPath)) {
    return new NextResponse('Plot not found', { status: 404 });
  }

  try {
    const buffer = fs.readFileSync(plotPath);
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    });
  } catch {
    return new NextResponse('Error reading plot', { status: 500 });
  }
}
