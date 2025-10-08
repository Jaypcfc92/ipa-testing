import React from 'react';
import { FaPlay } from 'react-icons/fa';
import { Source } from '@/app/lib/constants';
import {
  useVideoMetadata,
  formatDuration,
} from '@/app/lib/hooks/useVideoMetadata';

interface VideoCardProps {
  video: Source;
  isActive: boolean;
  onClick: () => void;
}

const VideoCard: React.FC<VideoCardProps> = ({ video, isActive, onClick }) => {
  const { duration, thumbnail, isLoading } = useVideoMetadata(video.src);

  return (
    <div
      className={`
        p-3 mb-2 rounded-lg cursor-pointer transition-all duration-200 ease-in-out
        ${
          isActive
            ? 'bg-youtube-red/20 border-2 border-youtube-red shadow-sm'
            : 'bg-youtube-gray border-2 border-transparent hover:bg-youtube-light-gray/20 hover:border-youtube-red/50'
        }
      `}
      onClick={onClick}
    >
      <div className='flex space-x-3'>
        {/* Thumbnail del video */}
        <div className='relative flex-shrink-0 w-24 h-16 bg-youtube-gray rounded-lg overflow-hidden'>
          {isLoading ? (
            <div className='w-full h-full flex items-center justify-center bg-youtube-gray'>
              <div className='animate-spin rounded-full h-4 w-4 border-b-2 border-youtube-light-gray'></div>
            </div>
          ) : thumbnail ? (
            <img
              src={thumbnail}
              alt={video.name}
              className='w-full h-full object-cover'
              style={{
                imageRendering: 'auto',
              }}
            />
          ) : (
            <div className='w-full h-full flex items-center justify-center bg-youtube-darker'>
              <FaPlay className='w-6 h-6 text-youtube-light-gray' />
            </div>
          )}

          {/* Duración del video */}
          {duration && (
            <div className='absolute bottom-1 right-1 bg-black bg-opacity-75 text-white text-xs px-1 py-0.5 rounded'>
              {formatDuration(duration)}
            </div>
          )}

          {/* Indicador de video activo */}
          {isActive && (
            <div className='absolute inset-0 flex items-center justify-center bg-black bg-opacity-30'>
              <div className='w-6 h-6 bg-youtube-red rounded-full flex items-center justify-center'>
                <FaPlay className='w-3 h-3 text-white' />
              </div>
            </div>
          )}
        </div>

        {/* Información del video */}
        <div className='flex-1 min-w-0 flex flex-col justify-between'>
          <div>
            <h3
              className={`
                    text-sm font-medium leading-tight transition-colors duration-200
                     text-white
                  `}
              style={{
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {video.name}
            </h3>
            {/* <p className='text-xs text-gray-400 mt-1'>Grupo {video.group}</p> */}
          </div>

          {/* Estado de carga */}
          {isLoading && (
            <div className='flex items-center space-x-1 mt-1'>
              <div className='animate-spin rounded-full h-3 w-3 border-b border-youtube-light-gray'></div>
              <span className='text-xs text-youtube-light-gray'>
                Cargando...
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoCard;
