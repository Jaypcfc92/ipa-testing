import { useCallback, useState } from 'react';
import createLog from '@/app/lib/server-actions';

export default function useVideoEvents({
  url,
  userId,
  group,
}: {
  url: string;
  userId: string;
  group: string;
}) {
  const [previousTime, setPreviousTime] = useState(0);
  const handleEvent = useCallback(
    async (
      action: string,
      duration: number | undefined,
      currentTime: number | undefined
    ) => {
      // console.log('useVideoEvents: handleEvent called', {
      //   action,
      //   url,
      //   userId,
      //   type: 'video',
      //   group,
      //   duration,
      //   currentTime,
      // });
      await createLog({
        action,
        url,
        userId,
        type: 'video',
        group,
        duration,
        currentTime,
      });
    },
    [userId, url, group]
  );

  return {
    handleLoadPage: () => handleEvent('load page', undefined, undefined),
    handlePause: (e: React.SyntheticEvent<HTMLVideoElement, Event>) =>
      handleEvent(
        'pause',
        (e.target as HTMLVideoElement as HTMLVideoElement).duration,
        (e.target as HTMLVideoElement)?.currentTime ?? undefined
      ),
    handlePlay: (e: React.SyntheticEvent<HTMLVideoElement, Event>) =>
      handleEvent(
        'play',
        (e.target as HTMLVideoElement)?.duration ?? undefined,
        (e.target as HTMLVideoElement)?.currentTime ?? undefined
      ),
    handleEnded: (e: React.SyntheticEvent<HTMLVideoElement, Event>) =>
      handleEvent(
        'ended',
        (e.target as HTMLVideoElement)?.duration ?? undefined,
        (e.target as HTMLVideoElement)?.currentTime ?? undefined
      ),
    handleVolumeChange: (e: React.SyntheticEvent<HTMLVideoElement, Event>) =>
      handleEvent(
        'volume change',
        (e.target as HTMLVideoElement)?.duration ?? undefined,
        (e.target as HTMLVideoElement)?.currentTime ?? undefined
      ),
    handleSeeking: (e: React.SyntheticEvent<HTMLVideoElement, Event>) =>
      handleEvent(
        'seeking',
        (e.target as HTMLVideoElement)?.duration ?? undefined,
        previousTime ?? undefined
      ),
    handleSeeked: (e: React.SyntheticEvent<HTMLVideoElement, Event>) =>
      handleEvent(
        'seeked',
        (e.target as HTMLVideoElement)?.duration ?? undefined,
        (e.target as HTMLVideoElement)?.currentTime ?? undefined
      ),
    handleRateChange: (e: React.SyntheticEvent<HTMLVideoElement, Event>) =>
      handleEvent(
        'rate change',
        (e.target as HTMLVideoElement)?.duration ?? undefined,
        (e.target as HTMLVideoElement)?.currentTime ?? undefined
      ),
    handleCanPlay: (e: React.SyntheticEvent<HTMLVideoElement, Event>) =>
      handleEvent(
        'can play',
        (e.target as HTMLVideoElement)?.duration ?? undefined,
        (e.target as HTMLVideoElement)?.currentTime ?? undefined
      ),
    handleCanPlayThrough: (e: React.SyntheticEvent<HTMLVideoElement, Event>) =>
      handleEvent(
        'can play through',
        (e.target as HTMLVideoElement)?.duration ?? undefined,
        (e.target as HTMLVideoElement)?.currentTime ?? undefined
      ),
    handleLoadedMetaData: (e: React.SyntheticEvent<HTMLVideoElement, Event>) =>
      handleEvent(
        'loaded meta data',
        (e.target as HTMLVideoElement)?.duration ?? undefined,
        (e.target as HTMLVideoElement)?.currentTime ?? undefined
      ),
    handleTimeUpdate: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
      setPreviousTime((e.target as HTMLVideoElement)?.currentTime);
      handleEvent(
        'time update',
        (e.target as HTMLVideoElement)?.duration ?? undefined,
        (e.target as HTMLVideoElement)?.currentTime ?? undefined
      );
    },
    handleProgress: (e: React.SyntheticEvent<HTMLVideoElement, Event>) =>
      handleEvent(
        'progress',
        (e.target as HTMLVideoElement)?.duration ?? undefined,
        (e.target as HTMLVideoElement)?.currentTime ?? undefined
      ),
    handleStalled: (e: React.SyntheticEvent<HTMLVideoElement, Event>) =>
      handleEvent(
        'stalled',
        (e.target as HTMLVideoElement)?.duration ?? undefined,
        (e.target as HTMLVideoElement)?.currentTime ?? undefined
      ),
    handleSuspended: (e: React.SyntheticEvent<HTMLVideoElement, Event>) =>
      handleEvent(
        'suspended',
        (e.target as HTMLVideoElement)?.duration ?? undefined,
        (e.target as HTMLVideoElement)?.currentTime ?? undefined
      ),
    handleError: (e: React.SyntheticEvent<HTMLVideoElement, Event>) =>
      handleEvent(
        'error',
        (e.target as HTMLVideoElement)?.duration ?? undefined,
        (e.target as HTMLVideoElement)?.currentTime ?? undefined
      ),
    handleLike: (duration?: number, currentTime?: number) =>
      handleEvent('like', duration, currentTime),
    handleDislike: (duration?: number, currentTime?: number) =>
      handleEvent('dislike', duration, currentTime),
    handleShare: (
      socialNetwork: string,
      duration?: number,
      currentTime?: number
    ) => handleEvent(`share - ${socialNetwork}`, duration, currentTime),
  };
}
