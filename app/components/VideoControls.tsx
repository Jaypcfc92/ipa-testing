import React, { useState, useEffect, useRef } from 'react';
import ShareContainer from './ShareContainer';
import LikeButton from './LikeButton';
import DislikeButton from './DislikeButton';
import VolumeControl from './VolumeControl';

interface VideoControlsProps {
  // videoTitle: string;
  // isFullscreen: boolean;
  isVisible?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onVideoClick?: () => void;
  onShareClick: () => void;
  // Props para la barra de progreso
  currentTime?: number;
  duration?: number;
  onSeek?: (time: number) => void;
  // Props para likes/dislikes
  isLiked?: boolean;
  isDisliked?: boolean;
  isLikesLoading?: boolean;
  onLike?: () => void;
  onDislike?: () => void;
  // Prop para saber si el video terminó
  isEnded?: boolean;
  // Props para volumen
  volume: number;
  isMuted: boolean;
  onVolumeChange: (volume: number) => void;
  onMuteToggle: () => void;
  onVolumeInteractionChange?: (isInteracting: boolean) => void; // Callback para interacción con volumen
}

const VideoControls: React.FC<VideoControlsProps> = ({
  // videoTitle,
  isVisible = true,
  onMouseEnter,
  onMouseLeave,
  onVideoClick,
  onShareClick,
  currentTime = 0,
  duration = 0,
  onSeek,
  isLiked = false,
  isDisliked = false,
  isLikesLoading = false,
  onLike,
  onDislike,
  isEnded = false,
  volume,
  isMuted,
  onVolumeChange,
  onMuteToggle,
  onVolumeInteractionChange,
}) => {
  // const [isHoveringControls, setIsHoveringControls] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const hideTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const initialHideTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  // Función para mostrar controles
  const showControls = () => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }
  };

  // Función para ocultar controles con delay
  const hideControls = () => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }
    // La visibilidad se controla desde el componente padre
  };

  // Mostrar controles cuando el mouse entra en el video o controles
  const handleMouseEnter = () => {
    // setIsHoveringControls(true);
    showControls();
    onMouseEnter?.();
  };

  // Ocultar controles cuando el mouse sale del video o controles
  const handleMouseLeave = () => {
    // setIsHoveringControls(false);
    hideControls();
    onMouseLeave?.();
  };

  // Funciones para la barra de progreso
  const getProgressPercentage = () => {
    if (duration === 0) return 0;
    return (currentTime / duration) * 100;
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onSeek || !progressBarRef.current || duration === 0) return;

    const rect = progressBarRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = clickX / rect.width;
    const newTime = percentage * duration;

    onSeek(Math.max(0, Math.min(newTime, duration)));
  };

  const handleProgressMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    setIsDragging(true);
    handleProgressClick(e);
  };

  const handleProgressMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    handleProgressClick(e);
  };

  const handleProgressMouseUp = () => {
    setIsDragging(false);
  };

  // Touch handlers para mobile
  const handleProgressTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    if (!progressBarRef.current || !onSeek || duration === 0) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const touch = e.touches[0];
    const touchX = touch.clientX - rect.left;
    const percentage = Math.max(0, Math.min(touchX / rect.width, 1));
    const newTime = percentage * duration;
    onSeek(Math.max(0, Math.min(newTime, duration)));
  };

  // Formatear tiempo en mm:ss
  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds === 0) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // Manejar eventos globales para el drag
  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!isDragging || !progressBarRef.current || !onSeek || duration === 0)
        return;

      const rect = progressBarRef.current.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const percentage = Math.max(0, Math.min(clickX / rect.width, 1));
      const newTime = percentage * duration;

      onSeek(Math.max(0, Math.min(newTime, duration)));
    };

    const handleGlobalMouseUp = () => {
      setIsDragging(false);
    };

    // Touch equivalents
    const handleGlobalTouchMove = (e: TouchEvent) => {
      if (!isDragging || !progressBarRef.current || !onSeek || duration === 0)
        return;
      // Evitar el scroll mientras se arrastra
      e.preventDefault();
      const rect = progressBarRef.current.getBoundingClientRect();
      const touch = e.touches[0];
      if (!touch) return;
      const touchX = touch.clientX - rect.left;
      const percentage = Math.max(0, Math.min(touchX / rect.width, 1));
      const newTime = percentage * duration;
      onSeek(Math.max(0, Math.min(newTime, duration)));
    };

    const handleGlobalTouchEnd = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleGlobalMouseMove);
      document.addEventListener('mouseup', handleGlobalMouseUp);
      // usar passive:false para poder llamar preventDefault en touchmove
      document.addEventListener('touchmove', handleGlobalTouchMove, {
        passive: false,
      });
      document.addEventListener('touchend', handleGlobalTouchEnd);
    }

    return () => {
      document.removeEventListener('mousemove', handleGlobalMouseMove);
      document.removeEventListener('mouseup', handleGlobalMouseUp);
      document.removeEventListener(
        'touchmove',
        handleGlobalTouchMove as EventListener
      );
      document.removeEventListener('touchend', handleGlobalTouchEnd);
    };
  }, [isDragging, duration, onSeek]);

  // Limpiar timeouts al desmontar
  useEffect(() => {
    return () => {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
      if (initialHideTimeoutRef.current) {
        clearTimeout(initialHideTimeoutRef.current);
      }
    };
  }, []);

  // Efecto para manejar visibilidad inicial - ocultar después de 3 segundos
  useEffect(() => {
    if (initialHideTimeoutRef.current) {
      clearTimeout(initialHideTimeoutRef.current);
    }
    // La visibilidad se controla desde el componente padre
    // initialHideTimeoutRef.current = setTimeout(() => {
    //   if (!isHoveringControls) {
    //     setIsVisible(false);
    //   }
    // }, 3000);
  }, []); // Solo se ejecuta al montar el componente

  return (
    <>
      {/* Overlay invisible para capturar eventos en todo el video - z-index menor para no interferir */}
      <div
        className='absolute inset-0 z-5'
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={onVideoClick}
        style={{ pointerEvents: 'auto' }}
      />

      {/* Contenedor de controles - Esquina inferior izquierda */}
      <div
        ref={containerRef}
        className={`
          absolute bottom-16 z-20
          transition-all duration-300 ease-in-out
          ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'}
        `}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/* Píldora de tiempo arriba a la izquierda */}
        <div className='inline-flex items-center px-3 py-1 rounded-2xl bg-black/60 text-white text-[11px] md:text-[14px] font-semibold shadow-md border border-white/10'>
          <span>{formatTime(currentTime)}</span>
          <span className='mx-1 text-white/70'>/</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Barra de progreso */}
      <div
        className={`
           left-4 right-4 z-10 w-full min-w-[100%]
          transition-all duration-300 ease-in-out pr-10
          ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'}
        `}
        style={{
          bottom: '8px',
        }}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/* Contenedor de la barra de progreso */}
        <div className='bg-transparent w-full'>
          {/* Barra de progreso delgada con línea gris */}
          <div
            ref={progressBarRef}
            className='relative w-full h-[5px] md:h-[7px] bg-white/30 rounded-full cursor-pointer group'
            onClick={handleProgressClick}
            onMouseDown={handleProgressMouseDown}
            onMouseMove={handleProgressMouseMove}
            onMouseUp={handleProgressMouseUp}
            onTouchStart={handleProgressTouchStart}
          >
            {/* Barra de progreso visible */}
            <div
              className='absolute top-0 left-0 h-full bg-youtube-red rounded-full transition-all duration-100'
              style={{ width: `${getProgressPercentage()}%` }}
            />

            {/* Indicador de posición (knob rojo) */}
            <div
              className={`
                absolute top-1/2 -translate-y-1/2 w-4 h-4 md:w-4 md:h-4 bg-youtube-red rounded-full border-2 border-white shadow-lg
                transition-transform duration-100 opacity-0 group-hover:opacity-100
                ${isDragging ? 'scale-110 opacity-100' : ''}
              `}
              style={{
                left: `calc(${getProgressPercentage()}% - ${window.innerWidth < 768 ? '8px' : '10px'})`,
              }}
            />
          </div>
        </div>

        {/* Fila de controles debajo de la barra */}
        <div className='px-4 pb-0 flex items-center justify-between'>
          <div className='flex items-center space-x-2'>
            {/* Botones de like/dislike - solo mostrar si el video no ha terminado */}
            {!isEnded && (
              <>
                <div className='flex items-center space-x-1'>
                  <LikeButton
                    isLiked={isLiked}
                    isLoading={isLikesLoading}
                    onClick={onLike || (() => {})}
                    className='w-8 h-8 md:w-10 md:h-10'
                  />

                  <DislikeButton
                    isDisliked={isDisliked}
                    isLoading={isLikesLoading}
                    onClick={onDislike || (() => {})}
                    className='w-8 h-8 md:w-10 md:h-10'
                  />
                </div>

                {/* Separador */}
                <div className='w-px h-6 md:h-8 bg-white/30 mx-2' />
              </>
            )}

            {/* Contenedor de compartir */}
            <div className='flex items-center space-x-2'>
              <ShareContainer onShareClick={onShareClick} />
              <VolumeControl
                volume={volume}
                isMuted={isMuted}
                onVolumeChange={onVolumeChange}
                onMuteToggle={onMuteToggle}
                onVolumeInteractionChange={onVolumeInteractionChange}
                className='ml-1'
              />
            </div>
          </div>

          {/* Lado derecho - Tiempo del video */}
          {/* <div className='flex items-center space-x-2'>
            <div className='flex items-center px-2 py-1 bg-black/60 text-white text-xs md:text-sm font-mono mr-16'>
              <span>{formatTime(currentTime)}</span>
              <span className='mx-1 text-white/70'>/</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div> */}
        </div>
      </div>
    </>
  );
};

export default VideoControls;
