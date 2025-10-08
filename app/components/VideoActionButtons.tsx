import React from 'react';
import ShareContainer from './ShareContainer';
import LikeButton from './LikeButton';
import DislikeButton from './DislikeButton';

interface VideoActionButtonsProps {
  isVisible?: boolean;
  onShareClick: () => void;
  isLiked?: boolean;
  isDisliked?: boolean;
  isLikesLoading?: boolean;
  onLike?: () => void;
  onDislike?: () => void;
  isEnded?: boolean;
}

const VideoActionButtons: React.FC<VideoActionButtonsProps> = ({
  isVisible = true,
  onShareClick,
  isLiked = false,
  isDisliked = false,
  isLikesLoading = false,
  onLike,
  onDislike,
  isEnded = false,
}) => {
  return (
    <div
      className={`
        absolute bottom-12 left-4 z-50
        transition-all duration-300 ease-in-out
        ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'}
      `}
    >
      <div className='flex items-center space-x-2 bg-black/60 rounded-full px-4 py-2 backdrop-blur-sm border border-white/10'>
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
        <div className='flex items-center'>
          <ShareContainer onShareClick={onShareClick} />
        </div>
      </div>
    </div>
  );
};

export default VideoActionButtons;
