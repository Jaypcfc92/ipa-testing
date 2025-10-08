import React from 'react';
import { FaChevronLeft, FaRedo, FaUndo } from 'react-icons/fa';
import LikeButton from './LikeButton';
import DislikeButton from './DislikeButton';

interface SeriesEndScreenProps {
  onPrevious: () => void;
  onRepeat: () => void;
  // onRestartCurrent: () => void;
  onRestartSeries: () => void;
  hasPrevious: boolean;
  isVisible: boolean;
  // Likes
  isLiked?: boolean;
  isDisliked?: boolean;
  isLikesLoading?: boolean;
  onLike?: () => void;
  onDislike?: () => void;
}

const SeriesEndScreen: React.FC<SeriesEndScreenProps> = ({
  onPrevious,
  onRepeat,
  // onRestartCurrent,
  onRestartSeries,
  hasPrevious,
  isVisible,
  isLiked = false,
  isDisliked = false,
  isLikesLoading = false,
  onLike = () => {},
  onDislike = () => {},
}) => {
  if (!isVisible) return null;

  return (
    <div
      className='absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm z-50 p-2 sm:p-4 pointer-events-auto'
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <div className='bg-youtube-darker/95 backdrop-blur-md rounded-xl sm:rounded-2xl p-3 sm:p-4 md:p-8 border border-youtube-gray/50 shadow-2xl max-w-xl md:max-w-2xl w-full max-h-[90vh] overflow-y-auto'>
        <div className='text-center mb-4 sm:mb-6 md:mb-8'>
          <h2 className='text-lg sm:text-xl md:text-2xl font-bold text-white mb-1 sm:mb-2'>
            ¡Serie Completada!
          </h2>
          <p className='text-xs sm:text-sm md:text-base text-youtube-light-gray'>
            Has terminado de ver todos los episodios
          </p>
        </div>

        <div className='grid grid-cols-5 gap-3 sm:gap-4 md:gap-4'>
          {/* Ir al episodio anterior */}
          {hasPrevious && (
            <div className='flex flex-col items-center space-y-1 sm:space-y-2 md:space-y-3'>
              <button
                onClick={onPrevious}
                className='w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 lg:w-16 lg:h-16 rounded-full bg-youtube-gray hover:bg-youtube-light-gray/20 flex items-center justify-center transition-all duration-200 hover:scale-110 shadow-lg group'
              >
                <FaChevronLeft className='w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 lg:w-7 lg:h-7 text-white' />
              </button>
              <span className='text-xs sm:text-xs md:text-sm text-youtube-light-gray text-center font-medium leading-tight px-1'>
                Episodio anterior
              </span>
            </div>
          )}

          {/* Repetir el último episodio */}
          <div className='flex flex-col items-center space-y-1 sm:space-y-2 md:space-y-3'>
            <button
              onClick={onRepeat}
              className='w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 lg:w-16 lg:h-16 rounded-full bg-youtube-gray hover:bg-youtube-light-gray/20 flex items-center justify-center transition-all duration-200 hover:scale-110 shadow-lg group'
            >
              <FaRedo className='w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 lg:w-7 lg:h-7 text-white' />
            </button>
            <span className='text-xs sm:text-xs md:text-sm text-youtube-light-gray text-center font-medium leading-tight px-1'>
              Repetir episodio
            </span>
          </div>

          {/* Reiniciar la serie completa */}
          <div className='flex flex-col items-center space-y-1 sm:space-y-2 md:space-y-3'>
            <button
              onClick={onRestartSeries}
              className='w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 lg:w-16 lg:h-16 rounded-full bg-youtube-gray hover:bg-youtube-light-gray/20 flex items-center justify-center transition-all duration-200 hover:scale-110 shadow-lg group'
            >
              <FaUndo className='w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 lg:w-7 lg:h-7 text-white' />
            </button>
            <span className='text-xs sm:text-xs md:text-sm text-youtube-light-gray text-center font-medium leading-tight px-1'>
              Reiniciar serie
            </span>
          </div>

          {/* Me gusta */}
          <div className='flex flex-col items-center space-y-1 sm:space-y-2 md:space-y-3'>
            <LikeButton
              isLiked={isLiked}
              isLoading={isLikesLoading}
              onClick={onLike}
              className='w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 lg:w-16 lg:h-16'
            />
            <span className='text-xs sm:text-xs md:text-sm text-youtube-light-gray text-center font-medium leading-tight px-1'>
              Me gusta
            </span>
          </div>

          {/* No me gusta */}
          <div className='flex flex-col items-center space-y-1 sm:space-y-2 md:space-y-3'>
            <DislikeButton
              isDisliked={isDisliked}
              isLoading={isLikesLoading}
              onClick={onDislike}
              className='w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 lg:w-16 lg:h-16'
            />
            <span className='text-xs sm:text-xs md:text-sm text-youtube-light-gray text-center font-medium leading-tight px-1'>
              No me gusta
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SeriesEndScreen;
