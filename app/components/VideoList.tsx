import React from 'react';
import { Source } from '@/app/lib/constants';
import VideoCard from './VideoCard';

interface VideoListProps {
  videos: Source[];
  activeVideoId: string;
  onVideoSelect: (videoId: string) => void;
}

const VideoList: React.FC<VideoListProps> = ({
  videos,
  activeVideoId,
  onVideoSelect,
}) => {
  return (
    <div className='w-full md:w-80 bg-youtube-dark border-r border-youtube-gray overflow-y-auto h-full'>
      {/* Header del sidebar */}
      <div className='p-4 border-b border-youtube-gray bg-youtube-dark'>
        <h2 className='text-lg font-semibold text-white'>Videos del Grupo</h2>
        <p className='text-sm text-youtube-light-gray mt-1'>
          {videos.length} video{videos.length !== 1 ? 's' : ''} disponible
          {videos.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Lista de videos */}
      <div className='p-2'>
        {videos.length === 0 ? (
          <div className='p-4 text-center text-youtube-light-gray'>
            <p>No hay videos disponibles en este grupo</p>
          </div>
        ) : (
          videos.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              isActive={activeVideoId === video.identifier}
              onClick={() => onVideoSelect(video.identifier)}
            />
          ))
        )}
      </div>

      {/* Footer con información adicional */}
      {videos.length > 0 && (
        <div className='p-3 border-t border-youtube-gray bg-youtube-dark'>
          <p className='text-xs text-youtube-light-gray text-center'>
            Haz clic en un video para reproducirlo
          </p>
        </div>
      )}
    </div>
  );
};

export default VideoList;
