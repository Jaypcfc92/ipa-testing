import { useState, useEffect } from 'react';

interface VideoMetadata {
  duration: number | null;
  thumbnail: string | null;
  isLoading: boolean;
}

export const useVideoMetadata = (src: string): VideoMetadata => {
  const [duration, setDuration] = useState<number | null>(null);
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!src) {
      setIsLoading(false);
      return;
    }

    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.preload = 'metadata';
    video.muted = true; // Mute para evitar problemas de autoplay

    const handleLoadedMetadata = () => {
      setDuration(video.duration);

      // Generar thumbnail del video en un momento más representativo
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (ctx) {
        canvas.width = 320;
        canvas.height = 180;

        // Calcular un momento más representativo (20 segundos o 10% de la duración, lo que sea menor)
        const seekTime = Math.min(20, video.duration * 0.1);

        // Función para capturar el frame en el momento específico
        const captureFrame = () => {
          try {
            // Dibujar el frame del video en el canvas
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

            // Verificar si el canvas tiene contenido
            const imageData = ctx.getImageData(
              0,
              0,
              canvas.width,
              canvas.height
            );
            const pixels = imageData.data;
            // let hasContent = false;

            // Verificar si hay píxeles no negros
            for (let i = 0; i < pixels.length; i += 4) {
              const r = pixels[i];
              const g = pixels[i + 1];
              const b = pixels[i + 2];
              if (r > 10 || g > 10 || b > 10) {
                // No completamente negro
                // hasContent = true;
                break;
              }
            }

            // Convertir a data URL para usar como thumbnail
            const thumbnailDataUrl = canvas.toDataURL('image/jpeg', 0.9);

            setThumbnail(thumbnailDataUrl);
            setIsLoading(false);
          } catch (error) {
            setIsLoading(false);
          }
        };

        // Función para manejar el seek
        const handleSeeked = () => {
          video.removeEventListener('seeked', handleSeeked);
          captureFrame();
        };

        // Si el video ya está cargado lo suficiente, capturar inmediatamente
        if (video.readyState >= 2) {
          video.currentTime = seekTime;
          video.addEventListener('seeked', handleSeeked);
        } else {
          // Si no, esperar a que se cargue más contenido
          const handleCanPlay = () => {
            video.removeEventListener('canplay', handleCanPlay);
            video.currentTime = seekTime;
            video.addEventListener('seeked', handleSeeked);
          };

          video.addEventListener('canplay', handleCanPlay);

          // Timeout de seguridad
          setTimeout(() => {
            video.removeEventListener('canplay', handleCanPlay);
            if (isLoading) {
              captureFrame();
            }
          }, 5000);
        }
      } else {
        setIsLoading(false);
      }
    };

    const handleError = () => {
      setIsLoading(false);
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('error', handleError);

    video.src = src;
    video.load();

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('error', handleError);
    };
  }, [src]);

  return { duration, thumbnail, isLoading };
};

// Función helper para formatear duración
export const formatDuration = (seconds: number | null): string => {
  if (!seconds || isNaN(seconds)) return '0:00';

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
};
