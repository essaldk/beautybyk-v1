import { MedusaRequest, MedusaResponse } from "@medusajs/medusa"
import multer from "multer"
import path from "path"
import fs from "fs"

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), "static")
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true })
    }
    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    const ext = path.extname(file.originalname)
    cb(null, uniqueSuffix + ext)
  }
})

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true)
    } else {
      cb(new Error('Only image files are allowed!'), false)
    }
  }
})

// Middleware to handle multipart/form-data
const uploadMiddleware = upload.single('file')

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  try {
    // Handle the file upload
    uploadMiddleware(req, res, (err) => {
      if (err) {
        console.error('Upload error:', err)
        return res.status(400).json({
          success: false,
          error: err.message
        })
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: 'No file uploaded'
        })
      }

      // Return success response with file info
      const fileUrl = `/static/${req.file.filename}`
      
      res.json({
        success: true,
        message: 'File uploaded successfully',
        file: {
          originalName: req.file.originalname,
          filename: req.file.filename,
          size: req.file.size,
          mimetype: req.file.mimetype,
          url: fileUrl
        }
      })
    })
  } catch (error) {
    console.error('Upload error:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    })
  }
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    // List all uploaded files
    const staticDir = path.join(process.cwd(), "static")
    
    if (!fs.existsSync(staticDir)) {
      return res.json({
        success: true,
        files: []
      })
    }

    const files = fs.readdirSync(staticDir)
      .filter(file => {
        const ext = path.extname(file).toLowerCase()
        return ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'].includes(ext)
      })
      .map(file => {
        const filePath = path.join(staticDir, file)
        const stats = fs.statSync(filePath)
        
        return {
          filename: file,
          url: `/static/${file}`,
          size: stats.size,
          created: stats.birthtime
        }
      })
      .sort((a, b) => new Date(b.created).getTime() - new Date(a.created).getTime())

    res.json({
      success: true,
      files
    })
  } catch (error) {
    console.error('List files error:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    })
  }
}
