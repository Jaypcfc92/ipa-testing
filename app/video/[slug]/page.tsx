'use client';
import { usePathname, useSearchParams, useRouter } from 'next/navigation';
import { videosInformation } from '@/app/lib/constants';
import VideoPlayer from '@/app/components/VideoPlayer';
import useVideoEvents from '@/app/lib/hooks/useVideoEvents';
import { useEffect, useRef } from 'react';

const Page = ({ params }: { params: { slug: string } }) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const url = `${pathname}?${searchParams}`;
  const userId = searchParams.get('userId');

  const videoOnScreen = videosInformation.find(
    (video) => video.identifier === params.slug
  );
  const { handleLoadPage } = useVideoEvents({
    url,
    userId: userId ?? '',
    group: videoOnScreen?.group ?? '0',
  });

  const isValid = userId && userId.length > 0;
  const hasLoadedRef = useRef(false); // Ref to track if handleLoadPage has been called

  useEffect(() => {
    if (!isValid) {
      router.push('/error');
    } else if (!hasLoadedRef.current) {
      handleLoadPage();
      hasLoadedRef.current = true; // Set the ref to true after calling handleLoadPage
    }
  }, [handleLoadPage, isValid, router]);

  if (!userId || userId.length === 0) {
    return null; // No renderizar nada mientras se redirige
  }

  return (
    <div className='h-screen flex items-center justify-center'>
      <VideoPlayer
        src={`https://${process.env.NEXT_PUBLIC_BUCKET}.s3.amazonaws.com/${params.slug}.mp4`}
        width='100vw'
        height='100vh'
        userId={userId}
        url={url}
        group={videoOnScreen?.group}
      />
    </div>
  );
};

export default Page;
