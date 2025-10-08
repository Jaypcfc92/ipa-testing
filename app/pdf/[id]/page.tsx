'use client';
import { useEffect, useRef } from 'react';
import { usePathname, useSearchParams, useRouter } from 'next/navigation';
import usePDFEvents from '@/app/lib/hooks/usePDFEvents';
import { pdfInformation } from '@/app/lib/constants';
import Loading from '@/app/components/Loading';

const Page = ({ params }: { params: { id: string } }) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const url = `${pathname}?${searchParams}`;
  const userId = searchParams.get('userId');

  const { handleLoadPage } = usePDFEvents({
    url,
    userId: userId ?? '',
  });
  const pdfIdentifier = pdfInformation.identifier;
  const isValid = userId && userId.length > 0 && params?.id === pdfIdentifier;
  const hasLoadedRef = useRef(false); // Ref to track if handleLoadPage has been called

  useEffect(() => {
    if (!isValid) {
      router.push('/error');
    } else if (!hasLoadedRef.current) {
      handleLoadPage();
      hasLoadedRef.current = true; // Set the ref to true after calling handleLoadPage
      router.push(
        'https://drive.google.com/file/d/1vmqCAHh-JLFBX02fxPeKD0U12py8i8zY/view?usp=sharing'
      );
    }
  }, [handleLoadPage, isValid, router]);

  if (!userId || userId.length === 0) {
    return null; // No renderizar nada mientras se redirige
  }

  return <Loading text='PDF' />;
};

export default Page;
