'use client';
import React, { useState } from 'react';
import usePDFEvents from '@/app/lib/hooks/usePDFEvents';

export const PDFViewer = ({
  src,
  url,
  userId,
}: {
  src: string;
  url: string;
  userId: string;
}) => {
  const [clicked, setClicked] = useState(false);
  const { handleClick } = usePDFEvents({
    url,
    userId: userId ?? '',
  });

  const handleShowPDF = async () => {
    setClicked(true);
    await handleClick();
  };

  return (
    <div className='flex justify-center items-center h-screen text-3xl'>
      {!clicked ? (
        <button onClick={handleShowPDF}>Ver PDF</button>
      ) : (
        <iframe className='h-screen w-full' src={src} />
      )}
    </div>
  );
};

export default PDFViewer;
