'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { Loader2, AlertCircle } from 'lucide-react';

type ThemeMode = 'light' | 'sepia' | 'dark';

interface PdfCanvasReaderProps {
  fileUrl: string;
  theme: ThemeMode;
  zoom: number;
  onDocumentLoad?: (totalPages: number) => void;
  onPageChange?: (page: number) => void;
  loadingText?: string;
  errorText?: string;
}

interface PdfPageCanvasProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  containerWidth: number;
  zoom: number;
  theme: ThemeMode;
  defaultAspectRatio: number;
  onVisible: (pageNumber: number) => void;
}

function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  containerWidth,
  zoom,
  theme,
  defaultAspectRatio,
  onVisible,
}: PdfPageCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);
  const [isNearViewport, setIsNearViewport] = useState(pageNumber <= 3);
  const [aspectRatio, setAspectRatio] = useState(defaultAspectRatio);
  const [rendering, setRendering] = useState(false);

  const pageWidth = Math.max(240, Math.floor((containerWidth - 16) * zoom));
  const pageHeight = Math.floor(pageWidth * aspectRatio);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const nearObserver = new IntersectionObserver(
      (entries) => {
        setIsNearViewport(entries[0]?.isIntersecting ?? false);
      },
      { rootMargin: '1200px 0px' }
    );

    const visibleObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onVisible(pageNumber);
        }
      },
      { rootMargin: '-40% 0px -40% 0px', threshold: 0 }
    );

    nearObserver.observe(el);
    visibleObserver.observe(el);

    return () => {
      nearObserver.disconnect();
      visibleObserver.disconnect();
    };
  }, [pageNumber, onVisible]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!isNearViewport) {
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      return;
    }

    let cancelled = false;

    async function renderPage() {
      if (!canvas) return;
      setRendering(true);

      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const unscaledViewport = page.getViewport({ scale: 1 });
        const ratio = unscaledViewport.height / unscaledViewport.width;
        setAspectRatio(ratio);

        const fitScale = Math.max(0.2, (containerWidth - 16) / unscaledViewport.width);
        const scale = fitScale * zoom;
        const outputScale = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });

        const context = canvas.getContext('2d');
        if (!context || cancelled) return;

        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }

        const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined;
        const task = page.render({
          canvasContext: context,
          canvas,
          viewport,
          transform,
        });
        renderTaskRef.current = task;
        await task.promise;
      } catch (err: unknown) {
        const name = err && typeof err === 'object' && 'name' in err ? (err as { name: string }).name : '';
        if (name !== 'RenderingCancelledException' && !cancelled) {
          console.error(`Error rendering page ${pageNumber}:`, err);
        }
      } finally {
        if (!cancelled) {
          setRendering(false);
        }
      }
    }

    renderPage();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
    };
  }, [isNearViewport, pdfDoc, pageNumber, containerWidth, zoom]);

  return (
    <div
      ref={wrapperRef}
      style={{ width: pageWidth, minHeight: pageHeight }}
      className="relative flex items-center justify-center bg-white shadow-md rounded-sm overflow-hidden shrink-0"
      onContextMenu={(e) => e.preventDefault()}
      draggable={false}
    >
      {isNearViewport ? (
        <>
          <canvas
            ref={canvasRef}
            className="block pointer-events-none select-none"
            style={{
              filter: theme === 'dark' ? 'invert(0.9) hue-rotate(180deg)' : undefined,
            }}
            onContextMenu={(e) => e.preventDefault()}
            draggable={false}
          />
          {rendering && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/5 pointer-events-none">
              <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
            </div>
          )}
        </>
      ) : (
        <div className="text-xs text-slate-300 select-none">{pageNumber}</div>
      )}
    </div>
  );
}

export default function PdfCanvasReader({
  fileUrl,
  theme,
  zoom,
  onDocumentLoad,
  onPageChange,
  loadingText = 'Loading...',
  errorText = 'Failed to load document',
}: PdfCanvasReaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [loadedCount, setLoadedCount] = useState(0);
  const [defaultAspectRatio, setDefaultAspectRatio] = useState(1.414);
  const [containerWidth, setContainerWidth] = useState(800);
  const [docLoading, setDocLoading] = useState(true);
  const [docError, setDocError] = useState('');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const width = Math.min(el.clientWidth, 960);
      if (width > 0) setContainerWidth(width);
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !fileUrl) return;

    let cancelled = false;
    let activeDoc: PDFDocumentProxy | null = null;
    let activeTask: { destroy: () => Promise<void> } | null = null;

    async function loadPdf() {
      setDocLoading(true);
      setDocError('');

      try {
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

        const loadingTask = pdfjsLib.getDocument({
          url: fileUrl,
          disableAutoFetch: true,
          disableStream: false,
        });
        activeTask = loadingTask;

        const doc = await loadingTask.promise;
        if (cancelled) {
          await doc.cleanup();
          return;
        }

        activeDoc = doc;
        const firstPage = await doc.getPage(1);
        const vp = firstPage.getViewport({ scale: 1 });
        if (!cancelled) {
          setDefaultAspectRatio(vp.height / vp.width);
          setPdfDoc(doc);
          setNumPages(doc.numPages);
          setLoadedCount(Math.min(3, doc.numPages));
          onDocumentLoad?.(doc.numPages);
          onPageChange?.(1);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load PDF:', err);
          setDocError(errorText);
        }
      } finally {
        if (!cancelled) {
          setDocLoading(false);
        }
      }
    }

    loadPdf();

    return () => {
      cancelled = true;
      activeDoc?.cleanup().catch(() => {});
      activeTask?.destroy().catch(() => {});
    };
  }, [fileUrl]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || loadedCount >= numPages) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setLoadedCount((prev) => Math.min(prev + 3, numPages));
        }
      },
      { rootMargin: '400px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadedCount, numPages]);

  const handlePageVisible = useCallback(
    (page: number) => {
      onPageChange?.(page);
    },
    [onPageChange]
  );

  return (
    <div
      ref={containerRef}
      className="w-full flex flex-col items-center gap-4 py-3 sm:py-5 select-none"
      onContextMenu={(e) => e.preventDefault()}
      draggable={false}
    >
      {docLoading && (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-current opacity-70" />
          <p className="text-sm font-medium opacity-75">{loadingText}</p>
        </div>
      )}

      {docError && !docLoading && (
        <div className="flex flex-col items-center justify-center py-20 gap-2 text-red-500">
          <AlertCircle className="w-8 h-8" />
          <p className="text-sm font-medium">{docError}</p>
        </div>
      )}

      {!docLoading && !docError && pdfDoc && (
        <>
          <div className="w-full flex flex-col items-center gap-4 overflow-x-auto">
            {Array.from({ length: loadedCount }, (_, index) => (
              <PdfPageCanvas
                key={index + 1}
                pdfDoc={pdfDoc}
                pageNumber={index + 1}
                containerWidth={containerWidth}
                zoom={zoom}
                theme={theme}
                defaultAspectRatio={defaultAspectRatio}
                onVisible={handlePageVisible}
              />
            ))}
          </div>

          {loadedCount < numPages && (
            <div ref={sentinelRef} className="py-6 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin opacity-60" />
            </div>
          )}
        </>
      )}
    </div>
  );
}
