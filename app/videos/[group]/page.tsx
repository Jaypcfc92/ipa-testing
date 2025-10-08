'use client';
import { usePathname, useSearchParams, useRouter } from 'next/navigation';
import {
  getTestVideosByGroup,
  getTestVideoByIdentifier,
  Source,
  groups,
} from '@/app/lib/constants';
// import VideoList from '@/app/components/VideoList';
import VideoPlayerContainer from '@/app/components/VideoPlayerContainer';
import useVideoEvents from '@/app/lib/hooks/useVideoEvents';
import { useEffect, useRef, useState } from 'react';

const VideoGroupPage = ({ params }: { params: { group: string } }) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const url = `${pathname}?${searchParams}`;
  const userId = searchParams.get('userId');
  const videoParam = searchParams.get('video');

  // Estado para el video activo
  const [activeVideo, setActiveVideo] = useState<Source | null>(null);
  const [groupVideos, setGroupVideos] = useState<Source[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const hasLoadedRef = useRef(false);

  // Validación básica de usuario
  const isValidUser = userId && userId.length > 0;

  // Validación de grupo (grupos válidos hardcoded)
  const allGroups = groups;
  const isValidGroup = allGroups.includes(params.group);

  // Hook para tracking de eventos del video activo
  const { handleLoadPage } = useVideoEvents({
    url,
    userId: userId ?? '',
    group: activeVideo?.group ?? params.group,
  });

  // Efecto para cargar videos del grupo (solo una vez)
  useEffect(() => {
    if (!isValidUser || !isValidGroup) {
      router.push('/error');
      setIsLoading(false);
      return;
    }

    const videos = getTestVideosByGroup(params.group);
    setGroupVideos(videos);
    setIsLoading(false);
  }, [isValidUser, isValidGroup, params.group, router]);

  // Efecto para manejar el video activo basado en la URL
  useEffect(() => {
    if (groupVideos.length === 0) return;

    // Si no hay video específico en la URLs, usar el primero del grupo
    if (!videoParam) {
      const firstVideo = groupVideos[0];
      const newUrl = `/videos/${params.group}?userId=${userId}&video=${firstVideo.identifier}`;
      window.history.replaceState({}, '', newUrl);
      setActiveVideo(firstVideo);
      return;
    }

    // Si hay video específico, validarlo y cargarlo
    const requestedVideo = getTestVideoByIdentifier(videoParam);
    if (requestedVideo && requestedVideo.group === params.group) {
      setActiveVideo(requestedVideo);
    } else {
      // Video no encontrado o no pertenece al grupo, usar el primero
      const firstVideo = groupVideos[0];
      const newUrl = `/videos/${params.group}?userId=${userId}&video=${firstVideo.identifier}`;
      window.history.replaceState({}, '', newUrl);
      setActiveVideo(firstVideo);
    }
  }, [videoParam, groupVideos, params.group, userId]);

  // Efecto para registrar el evento de carga de página
  useEffect(() => {
    if (activeVideo && !hasLoadedRef.current) {
      handleLoadPage();
      hasLoadedRef.current = true;
    }
  }, [activeVideo, handleLoadPage]);

  // Función para cambiar de video
  const handleVideoSelect = (videoId: string) => {
    if (activeVideo?.identifier === videoId) return;

    const selectedVideo = getTestVideoByIdentifier(videoId);
    if (selectedVideo && selectedVideo.group === params.group) {
      // Actualizar estado local sin navegación completa (preserva interacción del usuario en Safari)
      let newUrl = `/videos/${params.group}?userId=${userId}&video=${videoId}`;

      // Preservar el parámetro autoplay si existe
      const currentUrl = new URL(window.location.href);
      if (currentUrl.searchParams.get('autoplay') === 'true') {
        newUrl += '&autoplay=true';
      }

      // Actualizar URL sin recargar (mantiene estado de interacción)
      window.history.pushState({}, '', newUrl);

      // Actualizar estado local para cambiar el video
      setActiveVideo(selectedVideo);
    }
  };

  // Loading state mientras se valida
  if (isLoading) {
    return (
      <div className='min-h-screen flex items-center justify-center bg-youtube-darker'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-youtube-red mx-auto'></div>
          <p className='mt-4 text-white'>Cargando videos</p>
        </div>
      </div>
    );
  }

  return (
    <div className='h-[100dvh] overflow-hidden md:min-h-screen md:overflow-visible flex flex-col md:flex-row bg-youtube-darker'>
      {/* Área principal del reproductor (izquierda) */}
      <div className='w-full h-[100dvh] md:h-auto md:flex-1 md:min-w-0'>
        <VideoPlayerContainer
          video={activeVideo}
          userId={userId ?? ''}
          isLoading={isLoading}
          videos={groupVideos}
          onVideoChange={handleVideoSelect}
        />
      </div>

      {/* Sidebar con lista de videos (derecha en desktop, debajo en móvil) */}
      {/* <div className='w-full md:w-auto flex-1 md:flex-none overflow-y-auto'>
        <VideoList
          videos={groupVideos}
          activeVideoId={activeVideo?.identifier ?? ''}
          onVideoSelect={handleVideoSelect}
        />
      </div> */}
    </div>
  );
};

export default VideoGroupPage;
