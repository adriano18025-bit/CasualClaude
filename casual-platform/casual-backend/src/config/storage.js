'use strict'

const { S3Client, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3')
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner')
const { randomUUID } = require('crypto')
const sharp = require('sharp')
const path = require('path')

const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId:     process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY
  }
})

const BUCKET = process.env.R2_BUCKET_NAME || 'casual-media'
const PUBLIC_URL = process.env.R2_PUBLIC_URL || ''

// Allowed MIME types
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']
const MAX_IMAGE_SIZE = 10 * 1024 * 1024   // 10MB
const MAX_VIDEO_SIZE = 200 * 1024 * 1024  // 200MB

// ---- Upload image (with resize + webp conversion) ----
async function uploadImage (buffer, options = {}) {
  const {
    folder    = 'photos',
    width     = 1080,
    height    = 1350,
    quality   = 82,
    fit       = 'cover'
  } = options

  // Process with sharp: resize + convert to webp
  const processed = await sharp(buffer)
    .resize(width, height, { fit, withoutEnlargement: true })
    .webp({ quality })
    .toBuffer()

  // Also generate thumbnail (400x500)
  const thumbnail = await sharp(buffer)
    .resize(400, 500, { fit: 'cover' })
    .webp({ quality: 70 })
    .toBuffer()

  const key       = `${folder}/${randomUUID()}.webp`
  const thumbKey  = `${folder}/thumbs/${randomUUID()}.webp`

  await Promise.all([
    r2.send(new PutObjectCommand({
      Bucket:      BUCKET,
      Key:         key,
      Body:        processed,
      ContentType: 'image/webp',
      CacheControl: 'public, max-age=31536000'
    })),
    r2.send(new PutObjectCommand({
      Bucket:      BUCKET,
      Key:         thumbKey,
      Body:        thumbnail,
      ContentType: 'image/webp',
      CacheControl: 'public, max-age=31536000'
    }))
  ])

  return {
    url:           `${PUBLIC_URL}/${key}`,
    thumbnail_url: `${PUBLIC_URL}/${thumbKey}`,
    key,
    thumbKey
  }
}

// ---- Upload video (direct stream, no processing) ----
async function uploadVideo (buffer, mimetype, options = {}) {
  const { folder = 'videos' } = options
  const ext = mimetype === 'video/webm' ? 'webm' : 'mp4'
  const key = `${folder}/${randomUUID()}.${ext}`

  await r2.send(new PutObjectCommand({
    Bucket:      BUCKET,
    Key:         key,
    Body:        buffer,
    ContentType: mimetype,
    CacheControl: 'public, max-age=31536000'
  }))

  return {
    url: `${PUBLIC_URL}/${key}`,
    key
  }
}

// ---- Generate presigned upload URL (for large files from client) ----
async function getPresignedUploadUrl (folder, ext, contentType) {
  const key = `${folder}/${randomUUID()}.${ext}`
  const command = new PutObjectCommand({
    Bucket:      BUCKET,
    Key:         key,
    ContentType: contentType
  })
  const url = await getSignedUrl(r2, command, { expiresIn: 3600 })
  return { url, key, publicUrl: `${PUBLIC_URL}/${key}` }
}

// ---- Delete file ----
async function deleteFile (key) {
  await r2.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }))
}

// ---- Validation helpers ----
function validateImageFile (mimetype, size) {
  if (!ALLOWED_IMAGE_TYPES.includes(mimetype)) {
    throw new Error('Formato no permitido. Use JPEG, PNG o WebP.')
  }
  if (size > MAX_IMAGE_SIZE) {
    throw new Error('La imagen no puede superar 10MB.')
  }
}

function validateVideoFile (mimetype, size) {
  if (!ALLOWED_VIDEO_TYPES.includes(mimetype)) {
    throw new Error('Formato no permitido. Use MP4, WebM o MOV.')
  }
  if (size > MAX_VIDEO_SIZE) {
    throw new Error('El video no puede superar 200MB.')
  }
}

module.exports = {
  uploadImage,
  uploadVideo,
  getPresignedUploadUrl,
  deleteFile,
  validateImageFile,
  validateVideoFile
}
