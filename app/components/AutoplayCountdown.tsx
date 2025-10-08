import React, { useState, useEffect } from 'react';
import { Source } from '@/app/lib/constants';
import { useVideoMetadata } from '@/app/lib/hooks/useVideoMetadata';

interface AutoplayCountdownProps {
  isVisible: boolean;
  nextVideo: Source | null;
  onCancel: () => void;
  onAutoPlay: () => void;
  countdownSeconds?: number;
}

const AutoplayCountdown: React.FC<AutoplayCountdownProps> = ({
  isVisible,
  nextVideo,
  onCancel,
  onAutoPlay,
  countdownSeconds = 3,
}) => {
  const [timeLeft, setTimeLeft] = useState(countdownSeconds);
  const { thumbnail } = useVideoMetadata(nextVideo?.src ?? '');

  useEffect(() => {
    if (!isVisible) {
      setTimeLeft(countdownSeconds);
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          onAutoPlay();
          return countdownSeconds;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isVisible, countdownSeconds, onAutoPlay]);

  if (!isVisible || !nextVideo) return null;

  return (
    <div
      className='absolute bottom-4 right-4 bg-black/80 backdrop-blur-md rounded-lg md:rounded-xl p-4 md:p-6 border border-gray-700/50 shadow-xl max-w-xs md:max-w-2xl z-[9998]'
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className='flex items-center space-x-3 md:space-x-6'>
        {/* Miniatura del siguiente video */}
        <div className='relative w-16 h-12 md:w-64 md:h-40 bg-gray-800 rounded overflow-hidden flex-shrink-0'>
          {thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbnail}
              alt={`Siguiente: ${nextVideo.name}`}
              className='w-full h-full object-cover'
              style={{
                imageRendering: 'auto',
              }}
            />
          ) : (
            <div className='w-full h-full bg-gray-700 flex items-center justify-center'>
              <span className='text-gray-400 text-xs md:text-base'>📹</span>
            </div>
          )}
          {/* Overlay de play */}
          <div className='absolute inset-0 bg-black/30 flex items-center justify-center'>
            <div className='w-6 h-6 md:w-12 md:h-12 bg-white/90 rounded-full flex items-center justify-center'>
              <div className='w-0 h-0 border-l-[6px] md:border-l-[12px] border-l-gray-800 border-y-[4px] md:border-y-[8px] border-y-transparent ml-1 md:ml-2'></div>
            </div>
          </div>
        </div>

        {/* Información del video */}
        <div className='flex-1 min-w-0'>
          <p className='text-white text-sm md:text-xl font-semibold truncate'>
            {nextVideo.name}
          </p>
          <p className='text-gray-400 text-xs md:text-sm'>Siguiente episodio</p>
        </div>

        {/* Contador y botón cancelar */}
        <div className='flex flex-col items-center space-y-2 md:space-y-3'>
          {/* Círculo de progreso */}
          <div className='relative w-8 h-8 md:w-12 md:h-12'>
            <svg
              className='w-8 h-8 md:w-12 md:h-12 transform -rotate-90'
              viewBox='0 0 32 32'
            >
              <circle
                cx='16'
                cy='16'
                r='14'
                stroke='rgba(255,255,255,0.3)'
                strokeWidth='2'
                fill='none'
              />
              <circle
                cx='16'
                cy='16'
                r='14'
                stroke='white'
                strokeWidth='2'
                fill='none'
                strokeDasharray={`${2 * Math.PI * 14}`}
                strokeDashoffset={`${2 * Math.PI * 14 * (1 - timeLeft / countdownSeconds)}`}
                className='transition-all duration-1000 ease-linear'
              />
            </svg>
            <div className='absolute inset-0 flex items-center justify-center'>
              <span className='text-white text-xs md:text-sm font-bold'>
                {timeLeft}
              </span>
            </div>
          </div>

          {/* Botón cancelar */}
          <button
            onClick={onCancel}
            className='text-gray-400 hover:text-white text-xs md:text-sm underline transition-colors duration-200'
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
};

export default AutoplayCountdown;
