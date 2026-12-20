import { Link } from 'react-router-dom'
import { PublicShell } from './ui'

export default function DemoVideos() {
  return <PublicShell><div className="px-5 py-8 space-y-5">
    <h1 className="text-2xl font-extrabold">Vídeos de demonstração</h1>
    <p className="text-sm">Exemplos ilustrativos de exercícios na academia.</p>
    {['Exercício com halteres', 'Leg press 45°'].map((title, i) => <section key={title} className="space-y-2">
      <h2 className="font-bold">{title}</h2>
      <video poster={"/demo/video"+(i+1)+".jpg"} controls playsInline preload="metadata" className="w-full rounded-2xl bg-black" src={'/demo/video' + (i+1) + '.mp4'} />
    </section>)}
    <Link to="/aluno" className="font-semibold text-[var(--aluno-accent)]">Voltar</Link>
  </div></PublicShell>
}
