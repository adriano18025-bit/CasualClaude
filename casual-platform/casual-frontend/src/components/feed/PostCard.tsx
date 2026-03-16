'use client'

import Link from 'next/link'
import Image from 'next/image'
import { MapPin, Star, BadgeCheck, Zap } from 'lucide-react'
import { clsx } from 'clsx'
import { motion } from 'framer-motion'
import { Post } from '@/lib/services/posts.service'

interface PostCardProps {
  post:   Post
  index?: number
}

export default function PostCard({ post, index = 0 }: PostCardProps) {
  const location = [post.city, post.district].filter(Boolean).join(' / ')

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0  }}
      transition={{ duration: 0.4, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
    >
      <Link href={`/posts/${post.id}`} className="group block">
        <div className={clsx(
          'relative overflow-hidden rounded-2xl card-surface',
          'transition-all duration-300',
          'group-hover:border-border-strong group-hover:shadow-card-hover group-hover:-translate-y-1',
          post.is_boosted && 'ring-1 ring-primary/30'
        )}>

          {/* Image */}
          <div className="relative aspect-[3/4] overflow-hidden bg-bg-elevated">
            {post.cover_url ? (
              <Image
                src={post.cover_url}
                alt={post.stage_name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-4xl opacity-20">💫</span>
              </div>
            )}

            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-bg-base/90 via-transparent to-transparent" />

            {/* Boost badge */}
            {post.is_boosted && (
              <div className="absolute top-2.5 left-2.5 flex items-center gap-1
                              bg-primary/90 backdrop-blur-sm text-white
                              text-[10px] font-semibold px-2 py-1 rounded-full">
                <Zap size={9} fill="white" />
                Destacada
              </div>
            )}

            {/* Verified badge */}
            {post.is_verified && (
              <div className="absolute top-2.5 right-2.5">
                <BadgeCheck size={18} className="text-primary drop-shadow-lg" fill="rgba(255,26,94,0.2)" />
              </div>
            )}

            {/* Bottom info overlay */}
            <div className="absolute bottom-0 inset-x-0 p-3">
              <div className="flex items-end justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-white leading-tight line-clamp-1">
                    {post.stage_name}
                  </h3>
                  <p className="text-xs text-white/70 mt-0.5">{post.age} años</p>
                </div>

                {/* Rating */}
                {post.rating_avg > 0 && (
                  <div className="flex items-center gap-1 bg-black/40 backdrop-blur-sm
                                  px-2 py-1 rounded-full">
                    <Star size={10} className="text-primary" fill="#FF1A5E" />
                    <span className="text-[11px] text-white font-medium">
                      {post.rating_avg.toFixed(1)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Card body */}
          <div className="p-3.5">
            {/* Title */}
            <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed mb-2.5">
              {post.description}
            </p>

            {/* Footer */}
            <div className="flex items-center justify-between">
              {location ? (
                <div className="flex items-center gap-1 text-[11px] text-text-muted">
                  <MapPin size={11} />
                  <span className="line-clamp-1">{location}</span>
                </div>
              ) : (
                <div />
              )}

              {/* Category pill */}
              <span className="text-[10px] font-medium text-primary bg-primary-dim
                               px-2 py-0.5 rounded-full capitalize">
                {post.category}
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
