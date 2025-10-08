'use client';

const Loading = ({ text }: { text?: string }) => (
  <div className='flex justify-center items-center h-screen text-2xl'>
    <div>{text ? `Cargando ${text}...` : 'Cargando...'}</div>
  </div>
);

export default Loading;
