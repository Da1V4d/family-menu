import { useMemo } from 'react'

// 从菜名生成稳定的渐变色
const PALETTES: [string, string][] = [
  ['#FF6B6B', '#EE5A24'],
  ['#F9CA24', '#F0932B'],
  ['#6C5CE7', '#A29BFE'],
  ['#00B894', '#55EFC4'],
  ['#E17055', '#FAB1A0'],
  ['#0984E3', '#74B9FF'],
  ['#E84393', '#FD79A8'],
  ['#00CEC9', '#81ECEC'],
  ['#D63031', '#FF7675'],
  ['#636E72', '#B2BEC3'],
]

function hashName(name: string): number {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h << 5) - h + name.charCodeAt(i)
  return Math.abs(h)
}

interface RecipeImageProps {
  src: string | undefined | null
  name: string
  className?: string
  onClick?: () => void
}

export default function RecipeImage({ src, name, className = '', onClick }: RecipeImageProps) {
  const palette = useMemo(() => PALETTES[hashName(name) % PALETTES.length], [name])
  const initial = name.slice(0, 1)

  if (src) {
    return (
      <div className={`overflow-hidden ${className}`} onClick={onClick}>
        <img
          src={src}
          alt={name}
          className="w-full h-full object-cover"
          loading="lazy"
          onError={(e) => {
            // 图片加载失败时隐藏自身，显示占位
            ;(e.target as HTMLImageElement).style.display = 'none'
            const parent = (e.target as HTMLImageElement).parentElement
            if (parent) {
              const placeholder = parent.querySelector<HTMLDivElement>('[data-placeholder]')
              if (placeholder) placeholder.style.display = 'flex'
            }
          }}
        />
        {/* 隐藏占位，图片加载失败时显示 */}
        <div
          data-placeholder
          className="w-full h-full hidden items-center justify-center flex-col gap-1"
          style={{
            background: `linear-gradient(135deg, ${palette[0]}, ${palette[1]})`,
          }}
        >
          <span className="text-white text-3xl font-bold opacity-80">{initial}</span>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`overflow-hidden ${className}`}
      onClick={onClick}
    >
      <div
        className="w-full h-full flex flex-col items-center justify-center gap-1.5 select-none"
        style={{
          background: `linear-gradient(135deg, ${palette[0]}, ${palette[1]})`,
        }}
      >
        <span className="text-white text-3xl font-bold tracking-wide opacity-90">{initial}</span>
        <span className="text-white/70 text-[10px] tracking-wider">点击添加图片</span>
      </div>
    </div>
  )
}
