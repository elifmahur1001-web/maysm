import type { Metadata } from 'next';
import './style.css';
export const metadata: Metadata={title:'MEDAS | Medikal Sağlık Asistanı',description:'MEDAS V0.1 geliştirme prototipi',manifest:'/manifest.webmanifest'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="tr"><body>{children}</body></html>}
