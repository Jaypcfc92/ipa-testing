import React, { useState, useRef, useEffect } from 'react';
import useDeviceDetection from '@/app/lib/hooks/useDeviceDetection';
import { FaVolumeUp, FaVolumeDown, FaVolumeMute } from 'react-icons/fa';

interface VolumeControlProps {
  volume: number; // 0-1
  isMuted: boolean;
  onVolumeChange: (volume: number) => void;
  onMuteToggle: () => void;
  onVolumeInteractionChange?: (isInteracting: boolean) => void; // Callback para notificar interacción
  className?: string;
}

const VolumeControl: React.FC<VolumeControlProps> = ({
  volume,
  isMuted,
  onVolumeChange,
  onMuteToggle,
  onVolumeInteractionChange,
  className = '',
}) => {
  // La barra de volumen estará siempre visible
  const [isDragging, setIsDragging] = useState(false);
  const volumeBarRef = useRef<HTMLDivElement>(null);
  const { isMobile } = useDeviceDetection();

  // Función para obtener el icono de volumen según el estado
  const getVolumeIcon = () => {
    if (isMuted || volume === 0) {
      return <FaVolumeMute className='w-4 h-4 md:w-5 md:h-5' />;
    } else if (volume < 0.5) {
      return <FaVolumeDown className='w-4 h-4 md:w-5 md:h-5' />;
    } else {
      return <FaVolumeUp className='w-4 h-4 md:w-5 md:h-5' />;
    }
  };

  // Función para manejar el click del botón de volumen
  const handleVolumeButtonClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Siempre: mute/unmute
    onMuteToggle();
  };

  // Función para manejar el click en la barra de volumen
  const handleVolumeClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (!volumeBarRef.current || !onVolumeChange) return;

    const rect = volumeBarRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(clickX / rect.width, 1));

    onVolumeChange(percentage);
  };

  // Función para manejar el drag con mouse
  const handleVolumeMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    setIsDragging(true);
    onVolumeInteractionChange?.(true); // Notificar inicio de interacción
    handleVolumeClick(e);
  };

  // Función para manejar el drag con touch
  const handleVolumeTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (!volumeBarRef.current || !onVolumeChange) return;

    setIsDragging(true);
    onVolumeInteractionChange?.(true); // Notificar inicio de interacción

    // Simular click con la posición del touch
    const rect = volumeBarRef.current.getBoundingClientRect();
    const touchX = e.touches[0].clientX - rect.left;
    const percentage = Math.max(0, Math.min(touchX / rect.width, 1));

    onVolumeChange(percentage);
  };

  // Manejar eventos globales para el drag (mouse y touch)
  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!isDragging || !volumeBarRef.current || !onVolumeChange) return;

      const rect = volumeBarRef.current.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const percentage = Math.max(0, Math.min(clickX / rect.width, 1));

      onVolumeChange(percentage);
    };

    const handleGlobalTouchMove = (e: TouchEvent) => {
      if (!isDragging || !volumeBarRef.current || !onVolumeChange) return;

      e.preventDefault(); // Prevenir scroll en mobile

      const rect = volumeBarRef.current.getBoundingClientRect();
      const touchX = e.touches[0].clientX - rect.left;
      const percentage = Math.max(0, Math.min(touchX / rect.width, 1));

      onVolumeChange(percentage);
    };

    const handleGlobalMouseUp = () => {
      setIsDragging(false);
      onVolumeInteractionChange?.(false); // Notificar fin de interacción
    };

    const handleGlobalTouchEnd = () => {
      setIsDragging(false);
      onVolumeInteractionChange?.(false); // Notificar fin de interacción
    };

    if (isDragging) {
      // Eventos de mouse para desktop
      document.addEventListener('mousemove', handleGlobalMouseMove);
      document.addEventListener('mouseup', handleGlobalMouseUp);

      // Eventos de touch para mobile
      document.addEventListener('touchmove', handleGlobalTouchMove, {
        passive: false,
      });
      document.addEventListener('touchend', handleGlobalTouchEnd);
    }

    return () => {
      // Limpiar eventos de mouse
      document.removeEventListener('mousemove', handleGlobalMouseMove);
      document.removeEventListener('mouseup', handleGlobalMouseUp);

      // Limpiar eventos de touch
      document.removeEventListener('touchmove', handleGlobalTouchMove);
      document.removeEventListener('touchend', handleGlobalTouchEnd);
    };
  }, [isDragging, onVolumeChange]);

  // La barra permanece siempre visible; no se cierra por clics fuera

  return (
    <div
      className={`volume-control-container relative flex items-center space-x-2 ${className}`}
    >
      {/* Botón de mute/unmute */}
      <button
        onClick={handleVolumeButtonClick}
        className='w-8 h-8 md:w-10 md:h-10 flex items-center justify-center text-white hover:text-youtube-red transition-colors duration-200 relative z-40'
        title={isMuted ? 'Activar sonido' : 'Silenciar'}
      >
        {getVolumeIcon()}
      </button>

      {/* Barra de volumen - visible en todos los dispositivos */}
      <div className='volume-bar-container absolute left-full top-1/2 -translate-y-1/2 ml-1 md:ml-2 flex items-center space-x-1 md:space-x-2 bg-black/80 backdrop-blur-sm rounded-lg px-2 md:px-3 py-1 md:py-2 z-50'>
        {/* Barra de volumen horizontal */}
        <div
          ref={volumeBarRef}
          className='relative w-16 md:w-24 h-1 md:h-2 bg-white/30 rounded-full cursor-pointer group'
          onClick={handleVolumeClick}
          onMouseDown={handleVolumeMouseDown}
          onTouchStart={handleVolumeTouchStart}
        >
          {/* Barra de volumen visible */}
          <div
            className='absolute top-0 left-0 h-full bg-youtube-red rounded-full transition-all duration-100'
            style={{ width: `${isMuted ? 0 : volume * 100}%` }}
          />

          {/* Indicador de posición (knob) */}
          <div
            className={`
                absolute top-1/2 -translate-y-1/2 w-4 h-4  bg-youtube-red rounded-full border-2 border-white shadow-lg
                transition-transform duration-100 opacity-0 group-hover:opacity-100
                ${isDragging ? 'scale-125 opacity-100' : ''}
                ${isMobile ? 'opacity-100' : ''} 
              `}
            style={{
              left: `calc(${isMuted ? 0 : volume * 100}% - ${isMobile ? '8px' : '10px'})`,
            }}
          />
        </div>

        {/* Indicador de porcentaje */}
        <div className='text-white text-xs md:text-sm font-mono min-w-[3ch]'>
          {Math.round((isMuted ? 0 : volume) * 100)}%
        </div>
      </div>
    </div>
  );
};

export default VolumeControl;
