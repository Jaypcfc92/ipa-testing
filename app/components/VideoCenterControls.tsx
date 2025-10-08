import React from 'react';
import {
  FaPlay,
  FaPause,
  FaRedo,
  FaStepBackward,
  FaStepForward,
} from 'react-icons/fa';
import { TbShare3 } from 'react-icons/tb';
import LikeButton from './LikeButton';
import DislikeButton from './DislikeButton';

interface VideoCenterControlsProps {
  isVisible: boolean;
  isPlaying: boolean;
  hasPrevious: boolean;
  hasNext: boolean;
  onPlayPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onRepeat?: () => void;
  isEnded?: boolean;
  // Props para likes/dislikes cuando el video termine
  isLiked?: boolean;
  isDisliked?: boolean;
  isLikesLoading?: boolean;
  onLike?: () => void;
  onDislike?: () => void;
  onShareClick?: () => void;
}

const VideoCenterControls: React.FC<VideoCenterControlsProps> = ({
  isVisible,
  isPlaying,
  hasPrevious,
  hasNext,
  onPlayPause,
  onPrevious,
  onNext,
  onRepeat,
  isEnded = false,
  isLiked = false,
  isDisliked = false,
  isLikesLoading = false,
  onLike,
  onDislike,
  onShareClick,
}) => {
  if (!isVisible) return null;

  return (
    <div className='absolute inset-0 flex items-center justify-center bg-black/20 z-20 pointer-events-none'>
      <div className='flex flex-wrap items-center justify-center gap-4 md:gap-10 pointer-events-auto'>
        {isEnded ? (
          // Cuando el video termine: Me gusta, No me gusta, Compartir, Volver a reproducir
          <>
            {/* Botón de Anterior (solo al terminar) */}
            <div className='flex flex-col items-center space-y-2'>
              <button
                onClick={onPrevious}
                disabled={!hasPrevious}
                className={`
                  w-12 h-12 md:w-16 md:h-16 flex items-center justify-center
                  transition-all duration-200 ease-in-out
                  ${
                    hasPrevious
                      ? 'text-white hover:scale-110'
                      : 'text-youtube-light-gray cursor-not-allowed'
                  }
                `}
                title='Episodio anterior'
              >
                <FaStepBackward className='w-6 h-6 md:w-8 md:h-8' />
              </button>
              <span
                className={`text-xs md:text-sm font-medium ${hasPrevious ? 'text-white' : 'text-youtube-light-gray'}`}
              >
                Anterior
              </span>
            </div>

            {/* Botón de Me gusta */}
            <div className='flex flex-col items-center space-y-2'>
              <LikeButton
                isLiked={isLiked}
                isLoading={isLikesLoading}
                onClick={onLike || (() => {})}
                className='w-12 h-12 md:w-16 md:h-16'
              />
              <span className='text-xs md:text-sm font-medium text-white'>
                Me gusta
              </span>
            </div>

            {/* Botón de No me gusta */}
            <div className='flex flex-col items-center space-y-2'>
              <DislikeButton
                isDisliked={isDisliked}
                isLoading={isLikesLoading}
                onClick={onDislike || (() => {})}
                className='w-12 h-12 md:w-16 md:h-16'
              />
              <span className='text-xs md:text-sm font-medium text-white'>
                No me gusta
              </span>
            </div>

            {/* Botón de Compartir */}
            <div className='flex flex-col items-center space-y-2'>
              <button
                onClick={onShareClick || (() => {})}
                className='
                  w-12 h-12 md:w-16 md:h-16 flex items-center justify-center
                  text-white hover:scale-110
                  transition-all duration-200 ease-in-out
                '
                title='Compartir'
              >
                <TbShare3 className='w-6 h-6 md:w-8 md:h-8' />
              </button>
              <span className='text-xs md:text-sm font-medium text-white'>
                Compartir
              </span>
            </div>

            {/* Botón de Volver a reproducir */}
            <div className='flex flex-col items-center space-y-2'>
              <button
                onClick={onRepeat || (() => {})}
                className='
                  w-12 h-12 md:w-16 md:h-16 flex items-center justify-center
                  text-white hover:scale-110
                  transition-all duration-200 ease-in-out
                '
                title='Volver a reproducir'
              >
                <FaRedo className='w-6 h-6 md:w-8 md:h-8 ml-1' />
              </button>
              <span className='text-xs md:text-sm font-medium text-white'>
                Volver a reproducir
              </span>
            </div>

            {/* Botón de Siguiente (solo al terminar) */}
            <div className='flex flex-col items-center space-y-2'>
              <button
                onClick={onNext}
                disabled={!hasNext}
                className={`
                  w-12 h-12 md:w-16 md:h-16 flex items-center justify-center
                  transition-all duration-200 ease-in-out
                  ${
                    hasNext
                      ? 'text-white hover:scale-110'
                      : 'text-youtube-light-gray cursor-not-allowed'
                  }
                `}
                title='Episodio siguiente'
              >
                <FaStepForward className='w-6 h-6 md:w-8 md:h-8' />
              </button>
              <span
                className={`text-xs md:text-sm font-medium ${hasNext ? 'text-white' : 'text-youtube-light-gray'}`}
              >
                Siguiente
              </span>
            </div>
          </>
        ) : (
          // En pausa/reproducción: solo mostrar Play/Pause en el centro
          <>
            {/* Botón Central - Play/Pause */}
            <div className='flex flex-col items-center space-y-2'>
              <button
                onClick={onPlayPause}
                className='
                  w-16 h-16 md:w-20 md:h-20 flex items-center justify-center
                  text-white hover:scale-110
                  transition-all duration-200 ease-in-out
                '
                title={isPlaying ? 'Pausar' : 'Reproducir'}
              >
                {isPlaying ? (
                  // Icono de pausa
                  <FaPause className='w-8 h-8 md:w-10 md:h-10' />
                ) : (
                  // Icono de reproducir
                  <FaPlay className='w-8 h-8 md:w-10 md:h-10 ml-1' />
                )}
              </button>
              <span className='text-xs md:text-sm font-semibold text-white'>
                {isPlaying ? 'Pausar' : 'Reproducir'}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default VideoCenterControls;
