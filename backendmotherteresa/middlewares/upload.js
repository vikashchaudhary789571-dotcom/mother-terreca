const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Create uploads directory if it doesn't exist
const createUploadDirs = () => {
  const dirs = [
    'uploads',
    'uploads/videos',
    'uploads/thumbnails',
    'uploads/temp',
    'uploads/specializations',
    'uploads/users/logos',
    'uploads/users/banners',
    'uploads/users/gallery',
    'uploads/users/certificates',
    'uploads/doctors',
    'uploads/doctors/photos',
    'uploads/doctors/certificates',
    'uploads/doctors/gallery',
    'uploads/pharmacist',
    'uploads/pharmacist/photos',
    'uploads/pharmacist/certificates',
    'uploads/pharmacist/gallery',
    'uploads/agreements'
  ];

  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`📁 Created directory: ${dir}`);
    }
  });
};

createUploadDirs();

// Storage configuration for videos
const videoStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/videos/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'video-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// Storage configuration for thumbnails/images
const thumbnailStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/thumbnails/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'thumb-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// File filter for videos
const videoFileFilter = (req, file, cb) => {
  const allowedVideoTypes = /mp4|mov|avi|wmv|flv|mkv|webm|3gp|m4v|mpg|mpeg|qt|moov/;
  const extname = allowedVideoTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = file.mimetype.startsWith('video/') || allowedVideoTypes.test(file.mimetype);

  if (mimetype || extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only video files are allowed (mp4, mov, avi, wmv, flv, mkv, webm, etc.)'));
  }
};

// File filter for images
const imageFileFilter = (req, file, cb) => {
  const allowedImageTypes = /jpeg|jpg|png|gif|webp|jfif|avif|heic|bmp|tiff/;
  const extname = allowedImageTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = file.mimetype.startsWith('image/') || allowedImageTypes.test(file.mimetype);

  if (mimetype || extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp, jfif, avif, heic, etc.)'));
  }
};

// File filter for images and PDFs (for certificates)
const imageAndPdfFileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp|jfif|avif|heic|pdf/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = file.mimetype.startsWith('image/') || /pdf|application\/pdf/.test(file.mimetype);

  if (mimetype || extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files (jpeg, jpg, png, gif, webp, jfif, etc.) and PDF files are allowed'));
  }
};

// File filter for images only (for doctor gallery photos)
const imageFileFilterForDoctorPhotos = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp|jfif|avif|heic|bmp|tiff/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = file.mimetype.startsWith('image/') || allowedTypes.test(file.mimetype);

  if (mimetype || extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files are allowed for doctor photos (jpeg, jpg, png, gif, webp, jfif, etc.)'));
  }
};

// Multer upload configurations
const uploadVideo = multer({
  storage: videoStorage,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB max video size
  },
  fileFilter: videoFileFilter
});

const uploadThumbnail = multer({
  storage: thumbnailStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max image size
  },
  fileFilter: imageFileFilter
});

// Combined upload for video with thumbnail
const uploadVideoWithThumbnail = multer({
  storage: multer.diskStorage({
    destination: function (req, file, cb) {
      if (file.fieldname === 'video') {
        cb(null, 'uploads/videos/');
      } else if (file.fieldname === 'thumbnail') {
        cb(null, 'uploads/thumbnails/');
      } else {
        cb(null, 'uploads/temp/');
      }
    },
    filename: function (req, file, cb) {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const prefix = file.fieldname === 'video' ? 'video-' : 'thumb-';
      cb(null, prefix + uniqueSuffix + path.extname(file.originalname));
    }
  }),
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB max
  },
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'video') {
      videoFileFilter(req, file, cb);
    } else if (file.fieldname === 'thumbnail') {
      imageFileFilter(req, file, cb);
    } else {
      cb(new Error('Unexpected field'));
    }
  }
}).fields([
  { name: 'video', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 }
]);

// Error handling middleware for multer
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File size too large. Video max: 100MB, Image max: 5MB'
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Unexpected field in file upload'
      });
    }
    return res.status(400).json({
      success: false,
      message: err.message
    });
  } else if (err) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }
  next();
};

// Profile image upload configuration
const profileImageStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/Avatar/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const uploadProfileImage = multer({
  storage: profileImageStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max
  },
  fileFilter: imageFileFilter
});

// Specialization image upload configuration
const specializationImageStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = 'uploads/specializations/';
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'specialization-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const uploadSpecializationImage = multer({
  storage: specializationImageStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max
  },
  fileFilter: imageFileFilter
});

// User Signup Upload Configuration (logo, banner, gallery, certificates, doctor photos)
const userSignupStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    let uploadPath = 'uploads/temp/';
    
    // Determine upload path based on field name
    if (file.fieldname === 'logo') {
      uploadPath = 'uploads/users/logos/';
    } else if (file.fieldname === 'banner') {
      uploadPath = 'uploads/users/banners/';
    } else if (file.fieldname.startsWith('gallery')) {
      uploadPath = 'uploads/users/gallery/';
    } else if (file.fieldname.startsWith('certificates')) {
      uploadPath = 'uploads/users/certificates/';
    } else if (file.fieldname.includes('doctorPhoto')) {
      uploadPath = 'uploads/doctors/';
    }
    
    // Auto-create directory if doesn't exist
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const prefix = file.fieldname.replace(/\[\d+\]/g, '') + '-';
    cb(null, prefix + uniqueSuffix + path.extname(file.originalname));
  }
});

const uploadUserSignup = multer({
  storage: userSignupStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max per image/pdf
  },
  fileFilter: function(req, file, cb) {
    // Allow PDFs for certificates, images for everything else
    if (file.fieldname.startsWith('certificates')) {
      imageAndPdfFileFilter(req, file, cb);
    } else {
      imageFileFilter(req, file, cb);
    }
  }
});

// Doctor upload configuration (photo + certificates + gallery photos)
const doctorUploadStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    let uploadPath = 'uploads/doctors/';
    
    if (file.fieldname === 'photo') {
      uploadPath = 'uploads/doctors/photos/';
    } else if (file.fieldname.startsWith('certificate')) {
      uploadPath = 'uploads/doctors/certificates/';
    } else if (file.fieldname.startsWith('doctorPhoto')) {
      uploadPath = 'uploads/doctors/gallery/';
    }
    
    // Auto-create directory if doesn't exist
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    let prefix = 'doctor-';
    if (file.fieldname === 'photo') {
      prefix = 'doctor-photo-';
    } else if (file.fieldname.startsWith('certificate')) {
      prefix = 'doctor-cert-';
    } else if (file.fieldname.startsWith('doctorPhoto')) {
      prefix = 'doctor-gallery-';
    }
    cb(null, prefix + uniqueSuffix + path.extname(file.originalname));
  }
});

const uploadDoctor = multer({
  storage: doctorUploadStorage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max per file (for PDFs)
  },
  fileFilter: function(req, file, cb) {
    if (file.fieldname === 'photo') {
      imageFileFilter(req, file, cb);
    } else if (file.fieldname.startsWith('certificate')) {
      imageAndPdfFileFilter(req, file, cb);
    } else if (file.fieldname.startsWith('doctorPhoto')) {
      imageFileFilterForDoctorPhotos(req, file, cb);
    } else {
      cb(null, true);
    }
  }
});

// Gallery image upload configuration
const galleryUploadStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = 'uploads/users/gallery/';
    // Auto-create directory if doesn't exist
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'gallery-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const uploadGallery = multer({
  storage: galleryUploadStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max per image
  },
  fileFilter: imageFileFilter
});

// Pharmacist upload storage configuration
const pharmacistUploadStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    let uploadPath;
    if (file.fieldname === 'pharmacistPhoto') {
      uploadPath = 'uploads/pharmacist/photos/';
    } else if (file.fieldname.startsWith('certificate')) {
      uploadPath = 'uploads/pharmacist/certificates/';
    } else if (file.fieldname.startsWith('pharmacistGalleryPhoto')) {
      uploadPath = 'uploads/pharmacist/gallery/';
    } else {
      uploadPath = 'uploads/pharmacist/';
    }
    
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    let prefix = 'pharmacist-';
    if (file.fieldname === 'pharmacistPhoto') {
      prefix = 'photo-';
    } else if (file.fieldname.startsWith('certificate')) {
      prefix = 'cert-';
    } else if (file.fieldname.startsWith('pharmacistGalleryPhoto')) {
      prefix = 'gallery-';
    }
    cb(null, prefix + uniqueSuffix + path.extname(file.originalname));
  }
});

const uploadPharmacist = multer({
  storage: pharmacistUploadStorage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max per file
  },
  fileFilter: function(req, file, cb) {
    if (file.fieldname === 'pharmacistPhoto') {
      imageFileFilter(req, file, cb);
    } else if (file.fieldname.startsWith('certificate')) {
      imageAndPdfFileFilter(req, file, cb);
    } else if (file.fieldname.startsWith('pharmacistGalleryPhoto')) {
      imageFileFilterForDoctorPhotos(req, file, cb);
    } else {
      cb(null, true);
    }
  }
});

// PDF file filter (for agreements)
const pdfFileFilter = (req, file, cb) => {
  const allowedTypes = /pdf/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = file.mimetype === 'application/pdf';

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only PDF documents are allowed'));
  }
};

// Agreement upload configuration
const agreementStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = 'uploads/agreements/';
    // Auto-create directory if doesn't exist
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const userRole = req.user?.role || 'provider';
    cb(null, `agreement-${userRole}-${uniqueSuffix}.pdf`);
  }
});

const uploadAgreement = multer({
  storage: agreementStorage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max for PDF
  },
  fileFilter: pdfFileFilter
});

module.exports = {
  uploadVideo,
  uploadThumbnail,
  uploadVideoWithThumbnail,
  uploadProfileImage,
  uploadSpecializationImage,
  uploadUserSignup,
  uploadDoctor,
  uploadGallery,
  uploadPharmacist,
  uploadAgreement,
  handleMulterError
};




// const multer = require('multer');
// const path = require('path');
// const fs = require('fs');

// // Create uploads directory if it doesn't exist
// const createUploadDirs = () => {
//   const dirs = [
//     'uploads',
//     'uploads/videos',
//     'uploads/thumbnails',
//     'uploads/temp',
//     'uploads/specializations'
//   ];

//   dirs.forEach(dir => {
//     if (!fs.existsSync(dir)) {
//       fs.mkdirSync(dir, { recursive: true });
//     }
//   });
// };

// createUploadDirs();

// // Storage configuration for videos
// const videoStorage = multer.diskStorage({
//   destination: function (req, file, cb) {
//     cb(null, 'uploads/videos/');
//   },
//   filename: function (req, file, cb) {
//     const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
//     cb(null, 'video-' + uniqueSuffix + path.extname(file.originalname));
//   }
// });

// // Storage configuration for thumbnails/images
// const thumbnailStorage = multer.diskStorage({
//   destination: function (req, file, cb) {
//     cb(null, 'uploads/thumbnails/');
//   },
//   filename: function (req, file, cb) {
//     const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
//     cb(null, 'thumb-' + uniqueSuffix + path.extname(file.originalname));
//   }
// });

// // File filter for videos
// const videoFileFilter = (req, file, cb) => {
//   const allowedVideoTypes = /mp4|mov|avi|wmv|flv|mkv|webm/;
//   const extname = allowedVideoTypes.test(path.extname(file.originalname).toLowerCase());
//   const mimetype = allowedVideoTypes.test(file.mimetype);

//   if (mimetype && extname) {
//     return cb(null, true);
//   } else {
//     cb(new Error('Only video files are allowed (mp4, mov, avi, wmv, flv, mkv, webm)'));
//   }
// };

// // File filter for images
// const imageFileFilter = (req, file, cb) => {
//   const allowedImageTypes = /jpeg|jpg|png|gif|webp/;
//   const extname = allowedImageTypes.test(path.extname(file.originalname).toLowerCase());
//   const mimetype = allowedImageTypes.test(file.mimetype);

//   if (mimetype && extname) {
//     return cb(null, true);
//   } else {
//     cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
//   }
// };

// // Multer upload configurations
// const uploadVideo = multer({
//   storage: videoStorage,
//   limits: {
//     fileSize: 100 * 1024 * 1024 // 100MB max video size
//   },
//   fileFilter: videoFileFilter
// });

// const uploadThumbnail = multer({
//   storage: thumbnailStorage,
//   limits: {
//     fileSize: 5 * 1024 * 1024 // 5MB max image size
//   },
//   fileFilter: imageFileFilter
// });

// // Combined upload for video with thumbnail
// const uploadVideoWithThumbnail = multer({
//   storage: multer.diskStorage({
//     destination: function (req, file, cb) {
//       if (file.fieldname === 'video') {
//         cb(null, 'uploads/videos/');
//       } else if (file.fieldname === 'thumbnail') {
//         cb(null, 'uploads/thumbnails/');
//       } else {
//         cb(null, 'uploads/temp/');
//       }
//     },
//     filename: function (req, file, cb) {
//       const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
//       const prefix = file.fieldname === 'video' ? 'video-' : 'thumb-';
//       cb(null, prefix + uniqueSuffix + path.extname(file.originalname));
//     }
//   }),
//   limits: {
//     fileSize: 100 * 1024 * 1024 // 100MB max
//   },
//   fileFilter: (req, file, cb) => {
//     if (file.fieldname === 'video') {
//       videoFileFilter(req, file, cb);
//     } else if (file.fieldname === 'thumbnail') {
//       imageFileFilter(req, file, cb);
//     } else {
//       cb(new Error('Unexpected field'));
//     }
//   }
// }).fields([
//   { name: 'video', maxCount: 1 },
//   { name: 'thumbnail', maxCount: 1 }
// ]);

// // Error handling middleware for multer
// const handleMulterError = (err, req, res, next) => {
//   if (err instanceof multer.MulterError) {
//     if (err.code === 'LIMIT_FILE_SIZE') {
//       return res.status(400).json({
//         success: false,
//         message: 'File size too large. Video max: 100MB, Image max: 5MB'
//       });
//     }
//     if (err.code === 'LIMIT_UNEXPECTED_FILE') {
//       return res.status(400).json({
//         success: false,
//         message: 'Unexpected field in file upload'
//       });
//     }
//     return res.status(400).json({
//       success: false,
//       message: err.message
//     });
//   } else if (err) {
//     return res.status(400).json({
//       success: false,
//       message: err.message
//     });
//   }
//   next();
// };

// // Profile image upload configuration
// const profileImageStorage = multer.diskStorage({
//   destination: function (req, file, cb) {
//     cb(null, 'uploads/Avatar/');
//   },
//   filename: function (req, file, cb) {
//     const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
//     cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
//   }
// });

// const uploadProfileImage = multer({
//   storage: profileImageStorage,
//   limits: {
//     fileSize: 5 * 1024 * 1024 // 5MB max
//   },
//   fileFilter: imageFileFilter
// });

// // Specialization image upload configuration
// const specializationImageStorage = multer.diskStorage({
//   destination: function (req, file, cb) {
//     const dir = 'uploads/specializations/';
//     if (!fs.existsSync(dir)) {
//       fs.mkdirSync(dir, { recursive: true });
//     }
//     cb(null, dir);
//   },
//   filename: function (req, file, cb) {
//     const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
//     cb(null, 'specialization-' + uniqueSuffix + path.extname(file.originalname));
//   }
// });

// const uploadSpecializationImage = multer({
//   storage: specializationImageStorage,
//   limits: {
//     fileSize: 5 * 1024 * 1024 // 5MB max
//   },
//   fileFilter: imageFileFilter
// });

// module.exports = {
//   uploadVideo,
//   uploadThumbnail,
//   uploadVideoWithThumbnail,
//   uploadProfileImage,
//   uploadSpecializationImage,
//   handleMulterError
// };
