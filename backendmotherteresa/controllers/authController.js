const User = require('../models/User');
const Admin = require('../models/Admin');
const AppUser = require('../models/AppUser');
const crypto = require('crypto');
const logger = require('../utils/logger');
const { sendMail } = require('../utils/emailHelper');
const { generateUniqueID: generateUniqueIDUtil } = require('../utils/uniqueIdGenerator');

// Generate unique ID for providers using shared utility
const generateUniqueID = async () => {
    return generateUniqueIDUtil('provider_uniqueID', 4);
};


// ========== FORGOT PASSWORD WITH OTP (ALL ROLES) ==========
const OTP_EXPIRY_MINUTES = 10;
const otpStore = {};

function getUserModelByRole(role) {
  if (role === 'admin') return Admin;
  if (role === 'appuser') return AppUser;
  return User;
}

// @desc    Forgot password (send OTP)
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
  try {
    const { email, role } = req.body;
    if (!email || !role) {
      return res.status(400).json({ success: false, message: 'Email and role are required' });
    }
    const Model = getUserModelByRole(role.toLowerCase());
    const user = await Model.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpKey = `${role}:${email}`;
    otpStore[otpKey] = {
      otp,
      expires: Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
    };
    await sendMail({
      to: email,
      subject: 'Your OTP for Password Reset',
      text: `Your OTP is ${otp}. It is valid for ${OTP_EXPIRY_MINUTES} minutes.`
    });
    res.json({ success: true, message: 'OTP sent to email' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error sending OTP', error: error.message });
  }
};

// @desc    Verify OTP
// @route   POST /api/auth/verify-otp
// @access  Public
exports.verifyOtp = async (req, res) => {
  try {
    const { email, role, otp } = req.body;
    if (!email || !role || !otp) {
      return res.status(400).json({ success: false, message: 'Email, role, and OTP are required' });
    }
    const otpKey = `${role}:${email}`;
    const record = otpStore[otpKey];
    if (!record || record.otp !== otp) {
      return res.status(400).json({ success: false, message: 'Invalid OTP' });
    }
    if (Date.now() > record.expires) {
      delete otpStore[otpKey];
      return res.status(400).json({ success: false, message: 'OTP expired' });
    }
    otpStore[otpKey].verified = true;
    res.json({ success: true, message: 'OTP verified' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error verifying OTP', error: error.message });
  }
};

// @desc    Reset password after OTP verification
// @route   POST /api/auth/reset-password
// @access  Public
exports.resetPassword = async (req, res) => {
  try {
    const { email, role, newPassword } = req.body;
    if (!email || !role || !newPassword) {
      return res.status(400).json({ success: false, message: 'Email, role, and new password are required' });
    }
    const otpKey = `${role}:${email}`;
    const record = otpStore[otpKey];
    if (!record || !record.verified) {
      return res.status(400).json({ success: false, message: 'OTP not verified' });
    }
    const Model = getUserModelByRole(role.toLowerCase());
    const user = await Model.findOne({ email }).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    user.password = newPassword;
    await user.save();
    delete otpStore[otpKey];
    res.json({ success: true, message: 'Password reset successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error resetting password', error: error.message });
  }
};

// @desc    Register user (Hospital/Clinic/Medical)
// @route   POST /api/auth/signup
// @access  Public
exports.signup = async (req, res) => {
    try {
        // Convert string values to proper types (numbers, booleans, ObjectIDs)
        const convertTypes = (obj) => {
            if (typeof obj !== 'object' || obj === null) {
                return obj;
            }
            
            if (Array.isArray(obj)) {
                return obj.map(item => convertTypes(item));
            }
            
            const result = {};
            for (const [key, value] of Object.entries(obj)) {
                if (typeof value === 'string') {
                    // Convert string numbers to numbers
                    if (!isNaN(value) && value.trim() !== '') {
                        result[key] = Number(value);
                    }
                    // Convert string booleans to booleans
                    else if (value === 'true') {
                        result[key] = true;
                    }
                    else if (value === 'false') {
                        result[key] = false;
                    }
                    else {
                        result[key] = value;
                    }
                } else if (typeof value === 'object') {
                    result[key] = convertTypes(value);
                } else {
                    result[key] = value;
                }
            }
            return result;
        };
        
        // Parse nested objects from multipart form-data with proper array and type handling
        const parseNestedObject = (obj, prefix) => {
            const result = {};
            const keys = Object.keys(obj).filter(key => key.startsWith(prefix + '['));
            
            console.log(`[DEBUG parseNestedObject] Parsing prefix: "${prefix}"`);
            console.log(`[DEBUG parseNestedObject] Filtered keys for "${prefix}":`, keys);
            
            if (keys.length === 0) return null;
            
            keys.forEach(key => {
                const path = key
                    .replace(prefix, '')
                    .replace(/\[/g, '.')
                    .replace(/\]/g, '')
                    .split('.')
                    .filter(p => p !== '');
                
                let current = result;
                
                for (let i = 0; i < path.length - 1; i++) {
                    const part = path[i];
                    const nextPart = path[i + 1];
                    
                    if (!current[part]) {
                        // Check if next part is a number (array index)
                        current[part] = !isNaN(parseInt(nextPart)) ? [] : {};
                    }
                    current = current[part];
                }
                
                const lastKey = path[path.length - 1];
                let value = obj[key];
                
                // Convert string numbers to actual numbers
                if (!isNaN(value) && value !== '') {
                    value = Number(value);
                }
                
                // Convert string booleans to actual booleans
                if (value === 'true') value = true;
                if (value === 'false') value = false;
                
                current[lastKey] = value;
            });
            
            return Object.keys(result).length > 0 ? result : null;
        };

        // DEBUG: Log full request body to see what's being received
        console.log('=== FULL REQ.BODY ===');
        console.log(JSON.stringify(req.body, null, 2));
        console.log('=== KEYS IN REQ.BODY ===');
        console.log(Object.keys(req.body));
        console.log('======================');

        const { 
            name, 
            email, 
            password, 
            phone,
            whatsappNumber, 
            role
        } = req.body;

        // Parse nested objects - Check if already parsed (Postman) or need parsing (raw form-data)
        let address = req.body.address;
        let accountDetails = req.body.accountDetails;
        let hospitalDetails = req.body.hospitalDetails;
        let clinicDetails = req.body.clinicDetails;
        let medicalDetails = req.body.medicalDetails;
        
        // If not already objects, parse them from form-data keys
        if (typeof address === 'string' || !address) {
            address = parseNestedObject(req.body, 'address');
        } else {
            address = convertTypes(address);
        }
        
        if (typeof accountDetails === 'string' || !accountDetails) {
            accountDetails = parseNestedObject(req.body, 'accountDetails');
        } else {
            accountDetails = convertTypes(accountDetails);
        }
        
        if (typeof hospitalDetails === 'string' || !hospitalDetails) {
            hospitalDetails = parseNestedObject(req.body, 'hospitalDetails');
        } else {
            hospitalDetails = convertTypes(hospitalDetails);
        }
        
        if (typeof clinicDetails === 'string' || !clinicDetails) {
            clinicDetails = parseNestedObject(req.body, 'clinicDetails');
        } else {
            clinicDetails = convertTypes(clinicDetails);
        }
        
        if (typeof medicalDetails === 'string' || !medicalDetails) {
            medicalDetails = parseNestedObject(req.body, 'medicalDetails');
        } else {
            medicalDetails = convertTypes(medicalDetails);
        }

        // DEBUG: Log parsed values
        console.log('=== PARSED DATA DEBUG ===');
        console.log('address:', JSON.stringify(address, null, 2));
        console.log('hospitalDetails:', JSON.stringify(hospitalDetails, null, 2));
        console.log('clinicDetails:', JSON.stringify(clinicDetails, null, 2));
        console.log('medicalDetails:', JSON.stringify(medicalDetails, null, 2));
        console.log('req.body keys:', Object.keys(req.body));
        console.log('=========================');

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'User with this email already exists'
            });
        }

        // Check if phone number already exists
        const existingPhone = await User.findOne({ phone });
        if (existingPhone) {
            return res.status(400).json({
                success: false,
                message: 'User with this phone number already exists'
            });
        }

        // Generate unique ID
        const uniqueID = await generateUniqueID();

        // Create user object based on role
        const userData = {
            name,
            email,
            password,
            phone,
            role,
            uniqueID
        };

        // Add whatsappNumber if provided
        if (whatsappNumber) {
            userData.whatsappNumber = whatsappNumber;
        }

        // Add address if provided
        if (address) {
            userData.address = address;
        }

        // Handle image uploads
        if (req.files && req.files.length > 0) {
            userData.images = {};
            
            // Group files by field name
            const filesByField = {};
            req.files.forEach(file => {
                if (!filesByField[file.fieldname]) {
                    filesByField[file.fieldname] = [];
                }
                filesByField[file.fieldname].push(file);
            });
            
            // Logo
            if (filesByField.logo && filesByField.logo[0]) {
                userData.images.logo = filesByField.logo[0].path;
            }
            
            // Banner
            if (filesByField.banner && filesByField.banner[0]) {
                userData.images.banner = filesByField.banner[0].path;
            }
            
            // Gallery images
            if (filesByField.gallery) {
                userData.images.gallery = filesByField.gallery.map(file => ({
                    url: file.path,
                    caption: '',
                    uploadedAt: new Date()
                }));
            }
            
            // Certificates
            if (filesByField.certificates) {
                userData.images.certificates = filesByField.certificates.map(file => ({
                    url: file.path,
                    name: file.originalname,
                    uploadedAt: new Date()
                }));
            }
        }

        // Add account details if provided
        if (accountDetails) {
            userData.accountDetails = accountDetails;
        }

        // Add service discounts if provided (Dynamic - unlimited services)
        // Parse serviceDiscounts from form-data or JSON
        let serviceDiscounts = req.body.serviceDiscounts;
        if (typeof serviceDiscounts === 'string') {
            try {
                serviceDiscounts = JSON.parse(serviceDiscounts);
            } catch (e) {
                serviceDiscounts = null;
            }
        }
        // Also try parsing from form-data format: serviceDiscounts[0][serviceName], etc.
        if (!serviceDiscounts || !Array.isArray(serviceDiscounts)) {
            serviceDiscounts = parseNestedObject(req.body, 'serviceDiscounts');
            // Convert object with numeric keys to array
            if (serviceDiscounts && typeof serviceDiscounts === 'object' && !Array.isArray(serviceDiscounts)) {
                serviceDiscounts = Object.values(serviceDiscounts);
            }
        }
        if (serviceDiscounts && Array.isArray(serviceDiscounts) && serviceDiscounts.length > 0) {
            userData.serviceDiscounts = serviceDiscounts.map(sd => ({
                serviceName: sd.serviceName || sd.name || '',
                discountPercentage: parseFloat(sd.discountPercentage || sd.discount || 0),
                description: sd.description || '',
                isActive: sd.isActive !== false,
                createdAt: new Date()
            })).filter(sd => sd.serviceName && sd.discountPercentage >= 0);
        }

        // Add role-specific details and handle doctor photos
        switch (role) {
            case 'hospital':
                if (hospitalDetails) {
                    userData.hospitalDetails = hospitalDetails;
                }
                // Handle doctor photos for hospital - DYNAMIC (unlimited doctors)
                if (userData.hospitalDetails && userData.hospitalDetails.doctors && req.files && req.files.length > 0) {
                    // Create a map of doctor photos by index
                    const doctorPhotos = {};
                    const doctorGalleries = {};
                    
                    req.files.forEach(file => {
                        // Single doctor photo
                        const photoMatch = file.fieldname.match(/^doctorPhoto(\d+)$/);
                        if (photoMatch) {
                            doctorPhotos[parseInt(photoMatch[1])] = file.path;
                        }
                        
                        // Doctor gallery photos
                        const galleryMatch = file.fieldname.match(/^doctorGallery(\d+)$/);
                        if (galleryMatch) {
                            const doctorIndex = parseInt(galleryMatch[1]);
                            if (!doctorGalleries[doctorIndex]) {
                                doctorGalleries[doctorIndex] = [];
                            }
                            doctorGalleries[doctorIndex].push({
                                url: file.path,
                                caption: '',
                                uploadedAt: new Date()
                            });
                        }
                    });
                    
                    // Assign photos and galleries to doctors
                    userData.hospitalDetails.doctors = userData.hospitalDetails.doctors.map((doctor, index) => {
                        if (doctorPhotos[index]) {
                            doctor.photo = doctorPhotos[index];
                        }
                        if (doctorGalleries[index] && doctorGalleries[index].length > 0) {
                            doctor.photos = doctorGalleries[index];
                        }
                        return doctor;
                    });
                }
                break;
            case 'clinic':
                if (clinicDetails) {
                    userData.clinicDetails = clinicDetails;
                }
                // Handle doctor photos for clinic - DYNAMIC (unlimited doctors)
                if (userData.clinicDetails && userData.clinicDetails.doctors && req.files && req.files.length > 0) {
                    // Create a map of doctor photos by index
                    const doctorPhotos = {};
                    const doctorGalleries = {};
                    
                    req.files.forEach(file => {
                        // Single doctor photo
                        const photoMatch = file.fieldname.match(/^doctorPhoto(\d+)$/);
                        if (photoMatch) {
                            doctorPhotos[parseInt(photoMatch[1])] = file.path;
                        }
                        
                        // Doctor gallery photos
                        const galleryMatch = file.fieldname.match(/^doctorGallery(\d+)$/);
                        if (galleryMatch) {
                            const doctorIndex = parseInt(galleryMatch[1]);
                            if (!doctorGalleries[doctorIndex]) {
                                doctorGalleries[doctorIndex] = [];
                            }
                            doctorGalleries[doctorIndex].push({
                                url: file.path,
                                caption: '',
                                uploadedAt: new Date()
                            });
                        }
                    });
                    
                    // Assign photos and galleries to doctors
                    userData.clinicDetails.doctors = userData.clinicDetails.doctors.map((doctor, index) => {
                        if (doctorPhotos[index]) {
                            doctor.photo = doctorPhotos[index];
                        }
                        if (doctorGalleries[index] && doctorGalleries[index].length > 0) {
                            doctor.photos = doctorGalleries[index];
                        }
                        return doctor;
                    });
                }
                break;
            case 'medical':
                if (medicalDetails) {
                    userData.medicalDetails = medicalDetails;
                }
                // Handle medical store gallery photos
                if (req.files && req.files.length > 0) {
                    const galleryPhotos = req.files.filter(file => file.fieldname.startsWith('gallery'));
                    if (galleryPhotos.length > 0) {
                        if (!userData.images) {
                            userData.images = {};
                        }
                        userData.images.gallery = galleryPhotos.map(file => ({
                            url: file.path,
                            caption: '',
                            uploadedAt: new Date()
                        }));
                    }
                    
                    // Handle pharmacist photo if provided
                    const pharmacistPhoto = req.files.find(file => file.fieldname === 'pharmacistPhoto');
                    if (pharmacistPhoto && userData.medicalDetails && userData.medicalDetails.pharmacist) {
                        userData.medicalDetails.pharmacist.photo = pharmacistPhoto.path;
                    }
                    
                    // Handle pharmacist gallery photos if provided
                    const pharmacistGalleryPhotos = req.files.filter(file => file.fieldname === 'pharmacistGallery');
                    if (pharmacistGalleryPhotos.length > 0 && userData.medicalDetails && userData.medicalDetails.pharmacist) {
                        userData.medicalDetails.pharmacist.photos = pharmacistGalleryPhotos.map(file => ({
                            url: file.path,
                            caption: '',
                            uploadedAt: new Date()
                        }));
                        console.log(`✅ Added ${pharmacistGalleryPhotos.length} pharmacist gallery photos`);
                    }
                }
                break;
        }

        const user = await User.create(userData);

        // Generate token
        const token = user.getSignedJwtToken();

        res.status(201).json({
            success: true,
            message: `${role.charAt(0).toUpperCase() + role.slice(1)} registered successfully`,
            data: {
                user: {
                    id: user._id,
                    uniqueID: user.uniqueID,
                    name: user.name,
                    email: user.email,
                    phone: user.phone,
                    role: user.role,
                    isVerified: user.isVerified,
                    accountDetails: user.accountDetails,
                    medicalDetails: user.medicalDetails,
                    hospitalDetails: user.hospitalDetails,
                    clinicDetails: user.clinicDetails
                },
                token
            }
        });

    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({
            success: false,
            message: 'Error in registration',
            error: error.message
        });
    }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
    try {
        const { email, password, role } = req.body;

        // Check if user exists by email OR phone
        // If input contains @, treat as email, otherwise treat as phone
        let query;
        if (email.includes('@')) {
            query = { email: email };
        } else {
            // Normalize phone number (remove +91 or country code, keep last 10 digits)
            const normalizedPhone = email.replace(/\D/g, '').slice(-10);
            query = { phone: normalizedPhone };
        }

        const user = await User.findOne(query).select('+password');
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Check if role matches (if role is provided in login request)
        if (role && user.role !== role) {
            return res.status(401).json({
                success: false,
                message: `You are not registered as ${role}. Your account is registered as ${user.role}.`
            });
        }

        // Check if account is active
        if (!user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Your account has been deactivated. Please contact admin.'
            });
        }

        // Check password
        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Generate token
        const token = user.getSignedJwtToken();

        res.status(200).json({
            success: true,
            message: 'Login successful',
            data: {
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    phone: user.phone,
                    role: user.role,
                    isVerified: user.isVerified,
                    address: user.address,
                    geoLocation: user.geoLocation,
                    description: user.description,
                    website: user.website,
                    contactNumbers: user.contactNumbers,
                    businessHours: user.businessHours,
                    images: user.images,
                    hospitalDetails: user.hospitalDetails,
                    clinicDetails: user.clinicDetails,
                    medicalDetails: user.medicalDetails,
                    profileImage: user.profileImage
                },
                token
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Error in login',
            error: error.message
        });
    }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        res.status(200).json({
            success: true,
            data: user
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching user details',
            error: error.message
        });
    }
};

// @desc    Update user profile (Complete Profile Management)
// @route   PUT /api/auth/update-profile
// @access  Private
exports.updateProfile = async (req, res) => {
    try {
        console.log('📥 Update Profile Request for user:', req.user._id);
        console.log('📥 Request body:', JSON.stringify(req.body, null, 2));
        console.log('📁 Files:', req.files?.map(f => ({ fieldname: f.fieldname, filename: f.filename })));
        
        const updateData = { ...req.body };
        
        // Parse JSON strings
        ['address', 'accountDetails', 'medicalDetails'].forEach(field => {
            if (updateData[field] && typeof updateData[field] === 'string') {
                try {
                    updateData[field] = JSON.parse(updateData[field]);
                } catch (e) {
                    console.log(`Failed to parse ${field}:`, e.message);
                }
            }
        });
        
        // Handle pharmacist photo uploads and deletions for medical stores
        // Also handle deletion even if no new files are uploaded
        if (req.user.role === 'medical' && (
            (req.files && req.files.length > 0) || 
            req.body.keepPharmacistPhotoIds !== undefined || 
            req.body.keepStoreGalleryPhotoIds !== undefined ||
            req.body.deletePharmacistPhoto === 'true'
        )) {
            if (!updateData.medicalDetails) {
                updateData.medicalDetails = {};
            }
            // Get existing pharmacist data
            const user = await User.findById(req.user._id);
            if (!updateData.medicalDetails.pharmacist) {
                updateData.medicalDetails.pharmacist = user.medicalDetails?.pharmacist?.toObject() || {};
            }
            
            // Preserve existing gallery photos
            if (!updateData.medicalDetails.pharmacist.photos) {
                updateData.medicalDetails.pharmacist.photos = user.medicalDetails?.pharmacist?.photos || [];
            }
            
            // Handle store gallery photos
            if (!updateData.images) {
                updateData.images = user.images?.toObject() || {};
            }
            if (!updateData.images.gallery) {
                updateData.images.gallery = user.images?.gallery || [];
            }
            
            // STEP 1: First filter existing photos based on keepIds (DELETE LOGIC)
            // Handle pharmacist photo deletion - keep only photos with IDs in keepPharmacistPhotoIds
            if (req.body.keepPharmacistPhotoIds) {
                let keepIds = req.body.keepPharmacistPhotoIds;
                if (typeof keepIds === 'string') {
                    try {
                        keepIds = JSON.parse(keepIds);
                    } catch (e) {
                        keepIds = [];
                    }
                }
                console.log(`🔍 keepPharmacistPhotoIds received:`, keepIds);
                console.log(`📸 Current pharmacist photos count:`, updateData.medicalDetails.pharmacist.photos.length);
                
                if (Array.isArray(keepIds)) {
                    if (keepIds.length === 0) {
                        // If empty array, delete all existing photos
                        updateData.medicalDetails.pharmacist.photos = [];
                        console.log(`🗑️ Deleted all pharmacist photos`);
                    } else {
                        // Filter to keep only photos with matching IDs
                        updateData.medicalDetails.pharmacist.photos = updateData.medicalDetails.pharmacist.photos.filter((photo) => {
                            const photoId = photo._id ? photo._id.toString() : null;
                            const shouldKeep = photoId && keepIds.includes(photoId);
                            console.log(`📸 Photo ${photoId}: ${shouldKeep ? 'KEEP' : 'DELETE'}`);
                            return shouldKeep;
                        });
                        console.log(`✅ Filtered pharmacist photos. Kept ${updateData.medicalDetails.pharmacist.photos.length} photos`);
                    }
                }
            }
            
            // Handle store gallery photo deletion - keep only photos with IDs in keepStoreGalleryPhotoIds
            if (req.body.keepStoreGalleryPhotoIds) {
                let keepIds = req.body.keepStoreGalleryPhotoIds;
                if (typeof keepIds === 'string') {
                    try {
                        keepIds = JSON.parse(keepIds);
                    } catch (e) {
                        keepIds = [];
                    }
                }
                console.log(`🔍 keepStoreGalleryPhotoIds received:`, keepIds);
                console.log(`📸 Current store gallery photos count:`, updateData.images.gallery.length);
                
                if (Array.isArray(keepIds)) {
                    if (keepIds.length === 0) {
                        // If empty array, delete all existing photos
                        updateData.images.gallery = [];
                        console.log(`🗑️ Deleted all store gallery photos`);
                    } else {
                        // Filter to keep only photos with matching IDs
                        updateData.images.gallery = updateData.images.gallery.filter((photo) => {
                            const photoId = photo._id ? photo._id.toString() : null;
                            const shouldKeep = photoId && keepIds.includes(photoId);
                            console.log(`📸 Store Photo ${photoId}: ${shouldKeep ? 'KEEP' : 'DELETE'}`);
                            return shouldKeep;
                        });
                        console.log(`✅ Filtered store gallery photos. Kept ${updateData.images.gallery.length} photos`);
                    }
                }
            }
            
            // Handle pharmacist main photo deletion
            if (req.body.deletePharmacistPhoto === 'true') {
                console.log(`🗑️ Deleting pharmacist main photo`);
                updateData.medicalDetails.pharmacist.photo = '';
            }
            
            // STEP 2: Now append new photos (ADD LOGIC)
            if (req.files && req.files.length > 0) {
                req.files.forEach((file, index) => {
                    console.log(`🖼️ Processing file: ${file.fieldname} -> ${file.path}`);
                    if (file.fieldname === 'pharmacistPhoto') {
                        // Main pharmacist photo
                        updateData.medicalDetails.pharmacist.photo = `/${file.path.replace(/\\/g, '/')}`;
                        console.log(`✅ Set main pharmacist photo: ${updateData.medicalDetails.pharmacist.photo}`);
                    } else if (file.fieldname.startsWith('pharmacistGalleryPhoto')) {
                        // Pharmacist gallery photos - append to filtered existing
                        const photoUrl = `/${file.path.replace(/\\/g, '/')}`;
                        updateData.medicalDetails.pharmacist.photos.push({
                            url: photoUrl,
                            caption: '',
                            uploadedAt: new Date()
                        });
                        console.log(`✅ Added NEW pharmacist gallery photo: ${photoUrl}`);
                    } else if (file.fieldname.startsWith('storeGalleryPhoto')) {
                        // Store gallery photos - append to filtered existing
                        const photoUrl = `/${file.path.replace(/\\/g, '/')}`;
                        updateData.images.gallery.push({
                            url: photoUrl,
                            caption: '',
                            uploadedAt: new Date()
                        });
                        console.log(`✅ Added NEW store gallery photo: ${photoUrl}`);
                    }
                });
            }
            
            // Limit pharmacist gallery to 10 photos
            if (updateData.medicalDetails.pharmacist.photos && updateData.medicalDetails.pharmacist.photos.length > 10) {
                updateData.medicalDetails.pharmacist.photos = updateData.medicalDetails.pharmacist.photos.slice(-10);
            }
            
            // Limit store gallery to 10 photos
            if (updateData.images.gallery && updateData.images.gallery.length > 10) {
                updateData.images.gallery = updateData.images.gallery.slice(-10);
            }
        }
        
        // Remove any undefined, null values, and tracking fields
        Object.keys(updateData).forEach(key => {
            if (updateData[key] === undefined || updateData[key] === null) {
                delete updateData[key];
            }
            // Remove unnecessary tracking fields that shouldn't be saved
            if (key === 'deletedStoreGalleryPhotos' || 
                key === 'deletedPharmacistGalleryPhotos' ||
                key === 'keepPharmacistPhotoIds' ||
                key === 'keepStoreGalleryPhotoIds' ||
                key === 'deletePharmacistPhoto') {
                delete updateData[key];
            }
        });

        // Handle serviceDiscounts - parse from JSON string if needed
        if (updateData.serviceDiscounts) {
            let serviceDiscounts = updateData.serviceDiscounts;
            if (typeof serviceDiscounts === 'string') {
                try {
                    serviceDiscounts = JSON.parse(serviceDiscounts);
                } catch (e) {
                    delete updateData.serviceDiscounts;
                }
            }
            if (Array.isArray(serviceDiscounts)) {
                updateData.serviceDiscounts = serviceDiscounts.map(sd => ({
                    serviceName: sd.serviceName || sd.name || '',
                    discountPercentage: parseFloat(sd.discountPercentage || sd.discount || 0),
                    description: sd.description || '',
                    isActive: sd.isActive !== false,
                    createdAt: sd.createdAt || new Date()
                })).filter(sd => sd.serviceName && sd.discountPercentage >= 0);
            }
        }

        console.log('📝 Update data:', JSON.stringify(updateData, null, 2));

        // Fetch existing user data to merge with updates
        const existingUser = await User.findById(req.user._id);
        
        // Deep merge function for nested objects - Improved to skip empty strings/nulls (PATCH-like)
        const deepMerge = (target, source) => {
            const result = { ...target };
            for (const key in source) {
                const value = source[key];
                
                // If the source value is an empty string, null, or undefined, skip it to prevent clobbering
                if (value === "" || value === null || value === undefined) {
                    continue;
                }

                if (typeof value === 'object' && !Array.isArray(value)) {
                    result[key] = deepMerge(target[key] || {}, value);
                } else {
                    result[key] = value;
                }
            }
            return result;
        };
        
        // Build update object with proper merging
        const mergedData = {};
        
        // Handle nested objects with deep merging
        if (updateData.address) {
            mergedData.address = deepMerge(existingUser.address?.toObject() || {}, updateData.address);
        }
        
        if (updateData.accountDetails) {
            mergedData.accountDetails = deepMerge(existingUser.accountDetails?.toObject() || {}, updateData.accountDetails);
        }
        
        if (updateData.medicalDetails) {
            const existingMedicalDetails = existingUser.medicalDetails?.toObject() || {};
            mergedData.medicalDetails = deepMerge(existingMedicalDetails, updateData.medicalDetails);
            
            // Handle pharmacist photos array specially to prevent accidental deletion
            // If new files were uploaded (req.files contains pharmacistGalleryPhoto*), they are already in updateData.medicalDetails.pharmacist.photos
            if (updateData.medicalDetails.pharmacist?.photos && updateData.medicalDetails.pharmacist.photos.length > 0) {
                // If we have new photos, we might want to APPEND or REPLACE. 
                // Given the current frontend logic, it sends the full desired state.
                mergedData.medicalDetails.pharmacist.photos = updateData.medicalDetails.pharmacist.photos;
            } else if (existingMedicalDetails.pharmacist?.photos) {
                // If no new photos provided, PRESERVE EXISTING ONES
                if (!mergedData.medicalDetails.pharmacist) {
                    mergedData.medicalDetails.pharmacist = {};
                }
                mergedData.medicalDetails.pharmacist.photos = existingMedicalDetails.pharmacist.photos;
            }
        }
        
        if (updateData.hospitalDetails) {
            const existingHospitalDetails = existingUser.hospitalDetails?.toObject() || {};
            mergedData.hospitalDetails = deepMerge(existingHospitalDetails, updateData.hospitalDetails);
            
            // IMPORTANT: Preserve doctors array if not explicitly provided or if empty array is sent
            // Doctors should only be modified via dedicated doctor management APIs
            if (!updateData.hospitalDetails.doctors || updateData.hospitalDetails.doctors.length === 0) {
                // Preserve existing doctors - don't let profile update clear them
                if (existingHospitalDetails.doctors && existingHospitalDetails.doctors.length > 0) {
                    mergedData.hospitalDetails.doctors = existingHospitalDetails.doctors;
                    console.log('🔒 Preserved existing hospital doctors array:', existingHospitalDetails.doctors.length, 'doctors');
                }
            }
        }
        
        if (updateData.clinicDetails) {
            const existingClinicDetails = existingUser.clinicDetails?.toObject() || {};
            mergedData.clinicDetails = deepMerge(existingClinicDetails, updateData.clinicDetails);
            
            // IMPORTANT: Preserve doctors array if not explicitly provided or if empty array is sent
            // Doctors should only be modified via dedicated doctor management APIs
            if (!updateData.clinicDetails.doctors || updateData.clinicDetails.doctors.length === 0) {
                // Preserve existing doctors - don't let profile update clear them
                if (existingClinicDetails.doctors && existingClinicDetails.doctors.length > 0) {
                    mergedData.clinicDetails.doctors = existingClinicDetails.doctors;
                    console.log('🔒 Preserved existing doctors array:', existingClinicDetails.doctors.length, 'doctors');
                }
            }
        }
        
        // Handle top-level fields (skip empty strings)
        Object.keys(updateData).forEach(key => {
            if (!['address', 'accountDetails', 'medicalDetails', 'hospitalDetails', 'clinicDetails'].includes(key)) {
                if (updateData[key] !== "" && updateData[key] !== null && updateData[key] !== undefined) {
                    mergedData[key] = updateData[key];
                }
            }
        });

        console.log('🔄 Merged data to update:', JSON.stringify(mergedData, null, 2));

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $set: mergedData },
            { 
                new: true, 
                runValidators: false, // Disable validators to avoid issues
                strict: false // Allow non-schema fields
            }
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        console.log('✅ Profile updated successfully');

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: user
        });
    } catch (error) {
        console.error('❌ Error updating profile:', error);
        console.error('❌ Error message:', error.message);
        console.error('❌ Error stack:', error.stack);
        res.status(500).json({
            success: false,
            message: 'Error updating profile',
            error: error.message,
            details: error.toString()
        });
    }
};

// @desc    Update profile images (logo, banner, gallery)
// @route   PUT /api/auth/update-images
// @access  Private
exports.updateImages = async (req, res) => {
    try {
        const { logo, banner, gallery, certificates } = req.body;

        const updateData = {};

        if (logo) updateData['images.logo'] = logo;
        if (banner) updateData['images.banner'] = banner;
        if (gallery) updateData['images.gallery'] = gallery;
        if (certificates) updateData['images.certificates'] = certificates;

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $set: updateData },
            { new: true }
        );

        res.status(200).json({
            success: true,
            message: 'Images updated successfully',
            data: user.images
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error updating images',
            error: error.message
        });
    }
};

// @desc    Add image to gallery
// @route   POST /api/auth/gallery
// @access  Private
exports.addToGallery = async (req, res) => {
    try {
        // Check if file was uploaded
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Image file is required'
            });
        }
        
        const { caption } = req.body;
        
        // The file path is available in req.file.path
        const imageUrl = req.file.path;

        const user = await User.findByIdAndUpdate(
            req.user._id,
            {
                $push: {
                    'images.gallery': {
                        url: imageUrl,
                        caption: caption || '',
                        uploadedAt: new Date()
                    }
                }
            },
            { new: true }
        );

        res.status(200).json({
            success: true,
            message: 'Image added to gallery',
            data: user.images.gallery
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error adding image to gallery',
            error: error.message
        });
    }
};

// @desc    Remove image from gallery
// @route   DELETE /api/auth/gallery/:imageId
// @access  Private
exports.removeFromGallery = async (req, res) => {
    try {
        const { imageId } = req.params;

        const user = await User.findByIdAndUpdate(
            req.user._id,
            {
                $pull: {
                    'images.gallery': { _id: imageId }
                }
            },
            { new: true }
        );

        res.status(200).json({
            success: true,
            message: 'Image removed from gallery',
            data: user.images.gallery
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error removing image from gallery',
            error: error.message
        });
    }
};

// @desc    Update business hours
// @route   PUT /api/auth/business-hours
// @access  Private
exports.updateBusinessHours = async (req, res) => {
    try {
        const { businessHours } = req.body;

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { businessHours },
            { new: true }
        );

        res.status(200).json({
            success: true,
            message: 'Business hours updated successfully',
            data: user.businessHours
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error updating business hours',
            error: error.message
        });
    }
};

// @desc    Update geo-location
// @route   PUT /api/auth/geo-location
// @access  Private
exports.updateGeoLocation = async (req, res) => {
    try {
        const { coordinates, formattedAddress } = req.body;

        if (!coordinates || !Array.isArray(coordinates) || coordinates.length !== 2) {
            return res.status(400).json({
                success: false,
                message: 'Please provide valid coordinates [longitude, latitude]'
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            {
                geoLocation: {
                    type: 'Point',
                    coordinates,
                    formattedAddress: formattedAddress || ''
                }
            },
            { new: true }
        );

        res.status(200).json({
            success: true,
            message: 'Geo-location updated successfully',
            data: user.geoLocation
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error updating geo-location',
            error: error.message
        });
    }
};

// @desc    Add/Update doctor (Hospital/Clinic)
// @route   POST /api/auth/doctors
// @access  Private (Hospital/Clinic)
exports.addDoctor = async (req, res) => {
    try {
        const { role } = req.user;

        if (!['hospital', 'clinic'].includes(role)) {
            return res.status(403).json({
                success: false,
                message: 'Only hospitals and clinics can add doctors'
            });
        }

        console.log('📥 Add Doctor - Raw body:', JSON.stringify(req.body, null, 2));
        console.log('📁 Add Doctor - Files:', req.files?.map(f => ({ fieldname: f.fieldname, filename: f.filename })));

        let doctorData = { ...req.body };
        
        // Generate unique ID for doctor
        if (doctorData.name) {
            doctorData.uniqueID = await generateUniqueID();
        }
        
        // Parse JSON strings (when sent as FormData)
        if (typeof doctorData.degrees === 'string') {
            try {
                doctorData.degrees = JSON.parse(doctorData.degrees);
            } catch (e) {
                doctorData.degrees = [];
            }
        }
        if (typeof doctorData.availableDays === 'string') {
            try {
                doctorData.availableDays = JSON.parse(doctorData.availableDays);
            } catch (e) {
                doctorData.availableDays = [];
            }
        }
        if (typeof doctorData.timings === 'string') {
            try {
                doctorData.timings = JSON.parse(doctorData.timings);
            } catch (e) {
                doctorData.timings = { from: '', to: '' };
            }
        }
        if (typeof doctorData.serviceDiscounts === 'string') {
            try {
                doctorData.serviceDiscounts = JSON.parse(doctorData.serviceDiscounts);
                console.log('📊 Parsed serviceDiscounts from string:', JSON.stringify(doctorData.serviceDiscounts));
            } catch (e) {
                doctorData.serviceDiscounts = [];
                console.log('⚠️ Failed to parse serviceDiscounts, setting to empty array');
            }
        } else if (Array.isArray(doctorData.serviceDiscounts)) {
            console.log('📊 serviceDiscounts is already an array:', JSON.stringify(doctorData.serviceDiscounts));
        } else {
            doctorData.serviceDiscounts = [];
            console.log('⚠️ serviceDiscounts not provided, setting to empty array');
        }
        
        // Parse boolean fields
        if (typeof doctorData.isActive === 'string') {
            doctorData.isActive = doctorData.isActive === 'true';
        }
        
        // Parse numeric fields
        if (typeof doctorData.experience === 'string') {
            doctorData.experience = parseInt(doctorData.experience) || 0;
        }
        if (typeof doctorData.consultationFee === 'string') {
            doctorData.consultationFee = parseInt(doctorData.consultationFee) || 0;
        }
        
        // Parse certificates metadata if provided as string
        let certificatesMetadata = [];
        if (typeof doctorData.certificatesMetadata === 'string') {
            try {
                certificatesMetadata = JSON.parse(doctorData.certificatesMetadata);
            } catch (e) {
                certificatesMetadata = [];
            }
        }
        
        // Handle files from multer (photo + doctor gallery photos + certificates)
        doctorData.certificates = [];
        doctorData.photos = []; // Initialize photos array
        
        if (req.files && req.files.length > 0) {
            req.files.forEach((file, index) => {
                if (file.fieldname === 'photo') {
                    // Main profile photo
                    doctorData.photo = `/uploads/doctors/photos/${file.filename}`;
                } else if (file.fieldname.startsWith('doctorPhoto')) {
                    // Additional gallery photos for the doctor
                    // Extract caption if provided (e.g., doctorPhoto0Caption, doctorPhoto1Caption)
                    const photoIndex = parseInt(file.fieldname.replace('doctorPhoto', ''));
                    const captionFieldName = `doctorPhoto${photoIndex}Caption`;
                    const caption = req.body[captionFieldName] || '';
                    
                    doctorData.photos.push({
                        url: `/uploads/doctors/gallery/${file.filename}`,
                        caption: caption,
                        uploadedAt: new Date()
                    });
                } else if (file.fieldname.startsWith('certificate')) {
                    // Get certificate metadata by index or use file name
                    const certIndex = parseInt(file.fieldname.replace('certificate', '')) || index;
                    const metadata = certificatesMetadata[certIndex] || {};
                    
                    doctorData.certificates.push({
                        name: metadata.name || file.originalname.replace(/\.[^/.]+$/, ''),
                        url: `/uploads/doctors/certificates/${file.filename}`,
                        type: metadata.type || 'certificate',
                        uploadedAt: new Date()
                    });
                }
            });
        }
        
        // Limit to maximum 10 photos per doctor
        if (doctorData.photos && doctorData.photos.length > 10) {
            doctorData.photos = doctorData.photos.slice(0, 10);
        }
        
        // Always clean up: Remove photo field if it's empty/object (not a valid path string)
        if (doctorData.photo && (typeof doctorData.photo === 'object' || doctorData.photo === '')) {
            console.log('🧹 Removing invalid photo field:', typeof doctorData.photo);
            delete doctorData.photo;
        }
        
        // Remove certificatesMetadata and any certificate file fields from doctorData
        delete doctorData.certificatesMetadata;
        // Remove any certificate0, certificate1, etc. fields that are file objects or empty
        Object.keys(doctorData).forEach(key => {
            if (key.startsWith('certificate') && key !== 'certificates') {
                console.log(`🧹 Removing ${key} field:`, typeof doctorData[key]);
                delete doctorData[key];
            }
        });
        // If no certificates were processed, ensure it's an empty array not undefined
        if (!doctorData.certificates || doctorData.certificates.length === 0) {
            doctorData.certificates = [];
        }

        console.log('✅ Add Doctor - Final doctorData:', JSON.stringify(doctorData, null, 2));
        console.log('📊 Final serviceDiscounts:', JSON.stringify(doctorData.serviceDiscounts));
        console.log('📄 Final certificates:', JSON.stringify(doctorData.certificates));

        const fieldPath = role === 'hospital' ? 'hospitalDetails.doctors' : 'clinicDetails.doctors';
        console.log('📁 Saving to fieldPath:', fieldPath);

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $push: { [fieldPath]: doctorData } },
            { new: true }
        );

        const doctors = role === 'hospital' ? user.hospitalDetails?.doctors : user.clinicDetails?.doctors;
        const addedDoctor = doctors[doctors.length - 1]; // Get the last added doctor
        console.log('✅ Added doctor serviceDiscounts from DB:', JSON.stringify(addedDoctor?.serviceDiscounts));
        console.log('✅ Added doctor certificates from DB:', JSON.stringify(addedDoctor?.certificates));

        res.status(200).json({
            success: true,
            message: 'Doctor added successfully',
            data: doctors
        });
    } catch (error) {
        console.error('❌ Add Doctor Error:', error);
        res.status(500).json({
            success: false,
            message: 'Error adding doctor',
            error: error.message
        });
    }
};

// @desc    Update doctor
// @route   PUT /api/auth/doctors/:doctorId
// @access  Private (Hospital/Clinic)
exports.updateDoctor = async (req, res) => {
    try {
        const { role } = req.user;
        const { doctorId } = req.params;
        console.log('📝 Update Doctor - doctorId:', doctorId);
        let updateData = { ...req.body };

        if (!['hospital', 'clinic'].includes(role)) {
            return res.status(403).json({
                success: false,
                message: 'Only hospitals and clinics can update doctors'
            });
        }

        // Parse JSON strings (when sent as FormData)
        if (typeof updateData.degrees === 'string') {
            try {
                updateData.degrees = JSON.parse(updateData.degrees);
            } catch (e) {
                delete updateData.degrees;
            }
        }
        if (typeof updateData.availableDays === 'string') {
            try {
                updateData.availableDays = JSON.parse(updateData.availableDays);
            } catch (e) {
                delete updateData.availableDays;
            }
        }
        if (typeof updateData.timings === 'string') {
            try {
                updateData.timings = JSON.parse(updateData.timings);
            } catch (e) {
                delete updateData.timings;
            }
        }
        if (typeof updateData.serviceDiscounts === 'string') {
            try {
                updateData.serviceDiscounts = JSON.parse(updateData.serviceDiscounts);
            } catch (e) {
                delete updateData.serviceDiscounts;
            }
        }
        // Sanitize serviceDiscounts - strip _id/createdAt and ensure discountPercentage is a Number
        if (Array.isArray(updateData.serviceDiscounts)) {
            updateData.serviceDiscounts = updateData.serviceDiscounts
                .filter(sd => sd && typeof sd === 'object')
                .map(sd => ({
                    serviceName: String(sd.serviceName || '').trim(),
                    discountPercentage: Number(sd.discountPercentage) || 0,
                    description: String(sd.description || '').trim(),
                    isActive: sd.isActive !== false
                }))
                .filter(sd => sd.serviceName && sd.discountPercentage >= 0 && sd.discountPercentage <= 100);
        }
        if (typeof updateData.certificates === 'string') {
            try {
                updateData.certificates = JSON.parse(updateData.certificates);
            } catch (e) {
                delete updateData.certificates;
            }
        }
        // Sanitize certificates - strip _id and ensure valid type enum
        if (Array.isArray(updateData.certificates)) {
            const validCertTypes = ['degree', 'certificate', 'license', 'other'];
            updateData.certificates = updateData.certificates
                .filter(c => c && typeof c === 'object' && c.url)
                .map(c => {
                    const certObj = {
                        name: String(c.name || '').trim(),
                        url: String(c.url || '').trim(),
                        type: validCertTypes.includes(c.type) ? c.type : 'certificate'
                    };
                    // Only add uploadedAt if it's a valid date
                    if (c.uploadedAt && !isNaN(Date.parse(c.uploadedAt))) {
                        certObj.uploadedAt = new Date(c.uploadedAt);
                    }
                    return certObj;
                });
        }

        // Parse new certificates metadata
        let certificatesMetadata = [];
        if (typeof updateData.certificatesMetadata === 'string') {
            try {
                certificatesMetadata = JSON.parse(updateData.certificatesMetadata);
            } catch (e) {
                certificatesMetadata = [];
            }
        }
        
        // Handle files from multer (photo + new doctor gallery photos + new certificates)
        let newCertificates = [];
        let newDoctorPhotos = [];
        
        if (req.files && req.files.length > 0) {
            req.files.forEach((file, index) => {
                if (file.fieldname === 'photo') {
                    updateData.photo = `/uploads/doctors/photos/${file.filename}`;
                } else if (file.fieldname.startsWith('doctorPhoto')) {
                    // Additional gallery photos for the doctor
                    // Extract caption if provided (e.g., doctorPhoto0Caption, doctorPhoto1Caption)
                    const photoIndex = parseInt(file.fieldname.replace('doctorPhoto', ''));
                    const captionFieldName = `doctorPhoto${photoIndex}Caption`;
                    const caption = req.body[captionFieldName] || '';
                    
                    newDoctorPhotos.push({
                        url: `/uploads/doctors/gallery/${file.filename}`,
                        caption: caption,
                        uploadedAt: new Date()
                    });
                } else if (file.fieldname.startsWith('certificate')) {
                    const certIndex = parseInt(file.fieldname.replace('certificate', '')) || index;
                    const metadata = certificatesMetadata[certIndex] || {};
                    
                    newCertificates.push({
                        name: metadata.name || file.originalname.replace(/\.[^/.]+$/, ''),
                        url: `/uploads/doctors/certificates/${file.filename}`,
                        type: metadata.type || 'certificate',
                        uploadedAt: new Date()
                    });
                }
            });
        }
        
        // Use findById then mutate to ensure Mongoose sub-document logic works correctly
        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const fieldPath = role === 'hospital' ? 'hospitalDetails' : 'clinicDetails';
        
        // Safety check to ensure the details object exists
        if (!user[fieldPath]) {
            console.error(`❌ ${fieldPath} not found for user ${req.user._id}`);
            return res.status(404).json({
                success: false,
                message: `${role} details not found`
            });
        }

        if (!user[fieldPath].doctors || !Array.isArray(user[fieldPath].doctors)) {
            console.error(`❌ doctors array not found in ${fieldPath}`);
            return res.status(404).json({
                success: false,
                message: 'No doctors found in your details'
            });
        }

        // Locate the doctor sub-document using Mongoose's .id() method
        let doctorDoc;
        try {
            doctorDoc = user[fieldPath].doctors.id(doctorId);
        } catch (idError) {
            console.error('❌ Invalid doctorId format:', doctorId);
            return res.status(400).json({
                success: false,
                message: 'Invalid doctor ID format'
            });
        }
        
        if (!doctorDoc) {
            console.error(`❌ Doctor ${doctorId} not found in ${fieldPath}.doctors`);
            return res.status(404).json({
                success: false,
                message: 'Doctor not found in your details'
            });
        }

        // Handle doctor photos - respect deletions and add new ones
        let currentExistingPhotos = [];
        
        // Use photos or existingPhotos from body if provided (indicates deletions were handled)
        if (updateData.photos) {
            if (typeof updateData.photos === 'string') {
                try {
                    currentExistingPhotos = JSON.parse(updateData.photos);
                } catch (e) {
                    currentExistingPhotos = [];
                }
            } else {
                currentExistingPhotos = Array.isArray(updateData.photos) ? updateData.photos : [];
            }
        } else if (req.body.existingPhotos) {
            try {
                currentExistingPhotos = JSON.parse(req.body.existingPhotos);
            } catch (e) {
                currentExistingPhotos = [];
            }
        } else {
            // Get from database if not provided
            currentExistingPhotos = doctorDoc.photos || [];
        }

        // Ensure currentExistingPhotos have correct structure and filter out any invalid ones
        currentExistingPhotos = currentExistingPhotos.map(p => {
            if (typeof p === 'string') return { url: p, caption: '', uploadedAt: new Date() };
            // Ensure uploadedAt is a valid date or remove it to use default
            const pObj = { ...p };
            if (!pObj.uploadedAt || pObj.uploadedAt === '' || isNaN(Date.parse(pObj.uploadedAt))) {
                delete pObj.uploadedAt;
            }
            return pObj;
        });

        // Combine with new photos if any
        let finalPhotos = [];
        if (newDoctorPhotos.length > 0) {
            finalPhotos = [...currentExistingPhotos, ...newDoctorPhotos].slice(0, 10);
        } else {
            finalPhotos = currentExistingPhotos.slice(0, 10);
        }
        
        // STRICT WHITELIST - only allow fields that exist in the doctor sub-document schema
        // This prevents stray form fields (like clinicType) from leaking into parent clinicDetails
        const VALID_DOCTOR_FIELDS = ['name', 'uniqueID', 'phone', 'designation', 'specialization', 'degrees', 'experience', 'consultationFee', 'availableDays', 'timings', 'isActive', 'serviceDiscounts'];
        
        const cleanedUpdateData = {};
        
        VALID_DOCTOR_FIELDS.forEach(key => {
            if (updateData[key] !== undefined) {
                cleanedUpdateData[key] = updateData[key];
            }
        });

        // Special handling for specialization - must be a valid 24-char ObjectId
        if (cleanedUpdateData.specialization) {
            const val = cleanedUpdateData.specialization;
            if (!val || val === '' || val === 'Select Specialization' || val === '[object Object]') {
                delete cleanedUpdateData.specialization;
            } else {
                // Ensure it's a plain string ObjectId
                if (typeof val === 'object') {
                    cleanedUpdateData.specialization = val._id || val.$oid || String(val);
                }
                // If it's still not a valid 24-char hex ObjectId, remove it
                if (!/^[0-9a-fA-F]{24}$/.test(String(cleanedUpdateData.specialization))) {
                    console.log('⚠️ Removing invalid specialization ID:', cleanedUpdateData.specialization);
                    delete cleanedUpdateData.specialization;
                }
            }
        }
        
        // Add main photo if a new one was uploaded
        if (updateData.photo) {
            cleanedUpdateData.photo = updateData.photo;
        }

        // Add combined photos
        cleanedUpdateData.photos = finalPhotos;

        console.log(`📝 Update Doctor - Ready to update. IDs: User ${req.user._id}, Doctor ${doctorId}`);
        
        // Use .set() to update the sub-document
        doctorDoc.set(cleanedUpdateData);
        
        // Handle certificates - merge existing (after deletions) and new ones
        let finalCertificates = [];
        if (updateData.certificates) {
            let certsFromData = [];
            if (typeof updateData.certificates === 'string') {
                try {
                    certsFromData = JSON.parse(updateData.certificates);
                } catch (e) {
                    certsFromData = doctorDoc.certificates || [];
                }
            } else {
                certsFromData = Array.isArray(updateData.certificates) ? updateData.certificates : (doctorDoc.certificates || []);
            }
            finalCertificates = certsFromData;
        } else {
            finalCertificates = doctorDoc.certificates || [];
        }

        if (newCertificates.length > 0) {
            finalCertificates = [...finalCertificates, ...newCertificates];
        }
        
        // Ensure certificate dates are valid
        finalCertificates = finalCertificates.map(c => {
            const cObj = { ...c };
            if (!cObj.uploadedAt || cObj.uploadedAt === '' || isNaN(Date.parse(cObj.uploadedAt))) delete cObj.uploadedAt;
            return cObj;
        });

        doctorDoc.certificates = finalCertificates;

        // Mark modified
        user.markModified(`${fieldPath}.doctors`);

        console.log('💾 Saving user...');
        // validateModifiedOnly: true — only validates fields we actually changed,
        // not pre-existing fields in the document (like clinicDetails.clinicType)
        await user.save({ validateModifiedOnly: true });
        
        console.log('✅ Doctor updated successfully');
        res.status(200).json({
            success: true,
            message: 'Doctor updated successfully',
            data: user[fieldPath].doctors
        });
    } catch (error) {
        console.error('❌ Update Doctor Error:', error);
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            const fields = Object.keys(error.errors);
            console.error('📋 Validation Errors on fields:', fields);
            console.error('📋 Validation Messages:', messages);
            return res.status(400).json({
                success: false,
                message: 'Validation Error: ' + messages.join(', '),
                errors: messages,
                fields: fields
            });
        }
        if (error.name === 'CastError') {
            console.error('❌ CastError - path:', error.path, 'value:', error.value);
            return res.status(400).json({
                success: false,
                message: `Invalid value for field: ${error.path}`,
                error: error.message
            });
        }
        res.status(500).json({
            success: false,
            message: 'Error updating doctor',
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
};

// @desc    Add photo to doctor's gallery
// @route   POST /api/auth/doctors/:doctorId/photos
// @access  Private (Hospital/Clinic)
exports.addDoctorPhoto = async (req, res) => {
    try {
        const { role } = req.user;
        const { doctorId } = req.params;

        if (!['hospital', 'clinic'].includes(role)) {
            return res.status(403).json({
                success: false,
                message: 'Only hospitals and clinics can add photos to doctor profiles'
            });
        }

        // Check if file was uploaded
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Photo file is required'
            });
        }

        const photoPath = req.file.path;
        const { caption } = req.body;

        const fieldPath = role === 'hospital' ? 'hospitalDetails.doctors' : 'clinicDetails.doctors';

        // Find the user and update the specific doctor's photos array
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const doctors = role === 'hospital' ? user.hospitalDetails?.doctors : user.clinicDetails?.doctors;

        if (!doctors) {
            return res.status(404).json({
                success: false,
                message: 'No doctors found'
            });
        }

        const doctorIndex = doctors.findIndex(doctor => doctor._id.toString() === doctorId);
        if (doctorIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        // Check if the doctor already has 10 photos
        const currentPhotos = doctors[doctorIndex].photos || [];
        if (currentPhotos.length >= 10) {
            return res.status(400).json({
                success: false,
                message: 'Maximum 10 photos allowed per doctor'
            });
        }

        // Add the new photo to the doctor's photos array
        const newPhoto = {
            url: photoPath,
            caption: caption || '',
            uploadedAt: new Date()
        };

        // Initialize photos array if it doesn't exist
        if (!doctors[doctorIndex].photos) {
            doctors[doctorIndex].photos = [];
        }
        
        doctors[doctorIndex].photos.push(newPhoto);

        // Save the updated user
        const updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            { [fieldPath]: doctors },
            { new: true }
        );

        const updatedDoctors = role === 'hospital' ? updatedUser.hospitalDetails?.doctors : updatedUser.clinicDetails?.doctors;
        const updatedDoctor = updatedDoctors.find(doctor => doctor._id.toString() === doctorId);

        res.status(200).json({
            success: true,
            message: 'Doctor photo added successfully',
            data: updatedDoctor
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error adding doctor photo',
            error: error.message
        });
    }
};

// @desc    Remove photo from doctor's gallery
// @route   DELETE /api/auth/doctors/:doctorId/photos/:photoId
// @access  Private (Hospital/Clinic)
exports.removeDoctorPhoto = async (req, res) => {
    try {
        const { role } = req.user;
        const { doctorId, photoId } = req.params;

        if (!['hospital', 'clinic'].includes(role)) {
            return res.status(403).json({
                success: false,
                message: 'Only hospitals and clinics can remove photos from doctor profiles'
            });
        }

        const fieldPath = role === 'hospital' ? 'hospitalDetails.doctors' : 'clinicDetails.doctors';

        // Find the user and update the specific doctor's photos array
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const doctors = role === 'hospital' ? user.hospitalDetails?.doctors : user.clinicDetails?.doctors;

        if (!doctors) {
            return res.status(404).json({
                success: false,
                message: 'No doctors found'
            });
        }

        const doctorIndex = doctors.findIndex(doctor => doctor._id.toString() === doctorId);
        if (doctorIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        // Find and remove the specific photo
        const currentPhotos = doctors[doctorIndex].photos || [];
        const updatedPhotos = currentPhotos.filter(photo => photo._id.toString() !== photoId);

        if (currentPhotos.length === updatedPhotos.length) {
            return res.status(404).json({
                success: false,
                message: 'Photo not found'
            });
        }

        doctors[doctorIndex].photos = updatedPhotos;

        // Save the updated user
        const updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            { [fieldPath]: doctors },
            { new: true }
        );

        const updatedDoctors = role === 'hospital' ? updatedUser.hospitalDetails?.doctors : updatedUser.clinicDetails?.doctors;
        const updatedDoctor = updatedDoctors.find(doctor => doctor._id.toString() === doctorId);

        res.status(200).json({
            success: true,
            message: 'Doctor photo removed successfully',
            data: updatedDoctor
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error removing doctor photo',
            error: error.message
        });
    }
};

// @desc    Get all photos for a specific doctor
// @route   GET /api/auth/doctors/:doctorId/photos
// @access  Private (Hospital/Clinic) and Public for displaying
exports.getDoctorPhotos = async (req, res) => {
    try {
        const { role } = req.user || {}; // Could be public access
        const { doctorId } = req.params;

        // For public access, we don't require authentication
        // but we'll still return the photos if the doctor exists
        
        // We'll get the doctor info from the public endpoint
        // This assumes the user ID of the hospital/clinic is known
        // For now, we'll implement it for authenticated users
        
        let userId = req.user?._id;
        
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required to access doctor photos'
            });
        }
        
        if (!['hospital', 'clinic'].includes(role)) {
            return res.status(403).json({
                success: false,
                message: 'Only hospitals and clinics can access doctor photos'
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const doctors = role === 'hospital' ? user.hospitalDetails?.doctors : user.clinicDetails?.doctors;
        if (!doctors) {
            return res.status(404).json({
                success: false,
                message: 'No doctors found'
            });
        }

        const doctor = doctors.find(d => d._id.toString() === doctorId);
        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: 'Doctor not found'
            });
        }

        const photos = doctor.photos || [];

        res.status(200).json({
            success: true,
            count: photos.length,
            data: photos
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching doctor photos',
            error: error.message
        });
    }
};

// @desc    Remove doctor
// @route   DELETE /api/auth/doctors/:doctorId
// @access  Private (Hospital/Clinic)
exports.removeDoctor = async (req, res) => {
    try {
        const { role } = req.user;
        const { doctorId } = req.params;

        if (!['hospital', 'clinic'].includes(role)) {
            return res.status(403).json({
                success: false,
                message: 'Only hospitals and clinics can remove doctors'
            });
        }

        const fieldPath = role === 'hospital' ? 'hospitalDetails.doctors' : 'clinicDetails.doctors';

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $pull: { [fieldPath]: { _id: doctorId } } },
            { new: true }
        );

        const doctors = role === 'hospital' ? user.hospitalDetails?.doctors : user.clinicDetails?.doctors;

        res.status(200).json({
            success: true,
            message: 'Doctor removed successfully',
            data: doctors
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error removing doctor',
            error: error.message
        });
    }
};

// @desc    Get all doctors
// @route   GET /api/auth/doctors
// @access  Private (Hospital/Clinic)
exports.getDoctors = async (req, res) => {
    try {
        const { role } = req.user;

        if (!['hospital', 'clinic'].includes(role)) {
            return res.status(403).json({
                success: false,
                message: 'Only hospitals and clinics have doctors'
            });
        }

        const user = await User.findById(req.user._id);
        const doctors = role === 'hospital' ? user.hospitalDetails?.doctors : user.clinicDetails?.doctors;

        res.status(200).json({
            success: true,
            count: doctors?.length || 0,
            data: doctors || []
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching doctors',
            error: error.message
        });
    }
};

// ============ SERVICE DISCOUNTS MANAGEMENT ============

// @desc    Get all service discounts
// @route   GET /api/auth/service-discounts
// @access  Private (Hospital/Clinic/Medical)
exports.getServiceDiscounts = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            count: user.serviceDiscounts?.length || 0,
            data: user.serviceDiscounts || []
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching service discounts',
            error: error.message
        });
    }
};

// @desc    Add service discount
// @route   POST /api/auth/service-discounts
// @access  Private (Hospital/Clinic/Medical)
exports.addServiceDiscount = async (req, res) => {
    try {
        const { serviceName, discountPercentage, description, isActive } = req.body;

        // Validation
        if (!serviceName || serviceName.trim() === '') {
            return res.status(400).json({
                success: false,
                message: 'Service name is required'
            });
        }

        if (discountPercentage === undefined || discountPercentage === null) {
            return res.status(400).json({
                success: false,
                message: 'Discount percentage is required'
            });
        }

        const discount = parseFloat(discountPercentage);
        if (isNaN(discount) || discount < 0 || discount > 100) {
            return res.status(400).json({
                success: false,
                message: 'Discount percentage must be between 0 and 100'
            });
        }

        const newDiscount = {
            serviceName: serviceName.trim(),
            discountPercentage: discount,
            description: description?.trim() || '',
            isActive: isActive !== false,
            createdAt: new Date()
        };

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $push: { serviceDiscounts: newDiscount } },
            { new: true }
        );

        res.status(201).json({
            success: true,
            message: 'Service discount added successfully',
            data: user.serviceDiscounts
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error adding service discount',
            error: error.message
        });
    }
};

// @desc    Add multiple service discounts at once
// @route   POST /api/auth/service-discounts/bulk
// @access  Private (Hospital/Clinic/Medical)
exports.addBulkServiceDiscounts = async (req, res) => {
    try {
        const { serviceDiscounts } = req.body;

        if (!serviceDiscounts || !Array.isArray(serviceDiscounts) || serviceDiscounts.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide an array of service discounts'
            });
        }

        // Validate and format each discount
        const validDiscounts = [];
        const errors = [];

        serviceDiscounts.forEach((sd, index) => {
            if (!sd.serviceName || sd.serviceName.trim() === '') {
                errors.push(`Item ${index + 1}: Service name is required`);
                return;
            }

            const discount = parseFloat(sd.discountPercentage || sd.discount || 0);
            if (isNaN(discount) || discount < 0 || discount > 100) {
                errors.push(`Item ${index + 1}: Discount must be between 0 and 100`);
                return;
            }

            validDiscounts.push({
                serviceName: sd.serviceName.trim(),
                discountPercentage: discount,
                description: sd.description?.trim() || '',
                isActive: sd.isActive !== false,
                createdAt: new Date()
            });
        });

        if (validDiscounts.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No valid service discounts provided',
                errors
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $push: { serviceDiscounts: { $each: validDiscounts } } },
            { new: true }
        );

        res.status(201).json({
            success: true,
            message: `${validDiscounts.length} service discount(s) added successfully`,
            data: user.serviceDiscounts,
            errors: errors.length > 0 ? errors : undefined
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error adding service discounts',
            error: error.message
        });
    }
};

// @desc    Update service discount
// @route   PUT /api/auth/service-discounts/:discountId
// @access  Private (Hospital/Clinic/Medical)
exports.updateServiceDiscount = async (req, res) => {
    try {
        const { discountId } = req.params;
        const { serviceName, discountPercentage, description, isActive } = req.body;

        // Build update object
        const updateFields = {};
        
        if (serviceName !== undefined) {
            if (serviceName.trim() === '') {
                return res.status(400).json({
                    success: false,
                    message: 'Service name cannot be empty'
                });
            }
            updateFields['serviceDiscounts.$.serviceName'] = serviceName.trim();
        }

        if (discountPercentage !== undefined) {
            const discount = parseFloat(discountPercentage);
            if (isNaN(discount) || discount < 0 || discount > 100) {
                return res.status(400).json({
                    success: false,
                    message: 'Discount percentage must be between 0 and 100'
                });
            }
            updateFields['serviceDiscounts.$.discountPercentage'] = discount;
        }

        if (description !== undefined) {
            updateFields['serviceDiscounts.$.description'] = description.trim();
        }

        if (isActive !== undefined) {
            updateFields['serviceDiscounts.$.isActive'] = isActive;
        }

        if (Object.keys(updateFields).length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No update fields provided'
            });
        }

        const user = await User.findOneAndUpdate(
            { _id: req.user._id, 'serviceDiscounts._id': discountId },
            { $set: updateFields },
            { new: true }
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Service discount not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Service discount updated successfully',
            data: user.serviceDiscounts
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error updating service discount',
            error: error.message
        });
    }
};

// @desc    Remove service discount
// @route   DELETE /api/auth/service-discounts/:discountId
// @access  Private (Hospital/Clinic/Medical)
exports.removeServiceDiscount = async (req, res) => {
    try {
        const { discountId } = req.params;

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $pull: { serviceDiscounts: { _id: discountId } } },
            { new: true }
        );

        res.status(200).json({
            success: true,
            message: 'Service discount removed successfully',
            data: user.serviceDiscounts
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error removing service discount',
            error: error.message
        });
    }
};

// @desc    Replace all service discounts (overwrite)
// @route   PUT /api/auth/service-discounts
// @access  Private (Hospital/Clinic/Medical)
exports.replaceServiceDiscounts = async (req, res) => {
    try {
        const { serviceDiscounts } = req.body;

        if (!Array.isArray(serviceDiscounts)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide an array of service discounts'
            });
        }

        // Validate and format each discount
        const validDiscounts = serviceDiscounts
            .filter(sd => sd.serviceName && sd.serviceName.trim() !== '')
            .map(sd => ({
                serviceName: sd.serviceName.trim(),
                discountPercentage: Math.min(100, Math.max(0, parseFloat(sd.discountPercentage || sd.discount || 0))),
                description: sd.description?.trim() || '',
                isActive: sd.isActive !== false,
                createdAt: sd.createdAt || new Date()
            }));

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $set: { serviceDiscounts: validDiscounts } },
            { new: true }
        );

        res.status(200).json({
            success: true,
            message: 'Service discounts updated successfully',
            count: validDiscounts.length,
            data: user.serviceDiscounts
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error updating service discounts',
            error: error.message
        });
    }
};

// @desc    Add specialty (Hospital)
// @desc    Update contact numbers
// @route   PUT /api/auth/contact-numbers
// @access  Private
exports.updateContactNumbers = async (req, res) => {
    try {
        const { contactNumbers } = req.body;

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { contactNumbers },
            { new: true }
        );

        res.status(200).json({
            success: true,
            message: 'Contact numbers updated successfully',
            data: user.contactNumbers
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error updating contact numbers',
            error: error.message
        });
    }
};

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body;
        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }
        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'New password and confirm password do not match'
            });
        }

        const user = await User.findById(req.user._id).select('+password');

        // Check current password
        const isMatch = await user.matchPassword(currentPassword);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        user.password = newPassword;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password changed successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error changing password',
            error: error.message
        });
    }
};

// @desc    Get all users by role
// @route   GET /api/auth/users/:role
// @access  Private (Admin only - can be extended)
exports.getUsersByRole = async (req, res) => {
    try {
        const { role } = req.params;

        if (!['hospital', 'clinic', 'medical'].includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid role specified'
            });
        }

        const users = await User.find({ role });

        res.status(200).json({
            success: true,
            count: users.length,
            data: users
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching users',
            error: error.message
        });
    }
};

// @desc    Get hospital/clinic/medical details by ID
// @route   GET /api/auth/public/hospital/:id
// @access  Public
exports.getHospitalById = async (req, res) => {
    try {
        const { id } = req.params;

        const hospital = await User.findById(id);

        if (!hospital) {
            return res.status(404).json({
                success: false,
                message: 'Hospital not found'
            });
        }

        // Get all videos posted by this hospital
        const Video = require('../models/Video');
        const videos = await Video.find({ 
            hospital_id: id,
            publish_status: 'published'
        })
        .select('title description thumbnail video_url tags views_count likes_count comments_count published_at video_id')
        .sort({ published_at: -1 });

        // Get follower count
        const HospitalFollow = require('../models/HospitalFollow');
        const followerCount = await HospitalFollow.countDocuments({ hospital_id: id });

        res.status(200).json({
            success: true,
            data: {
                ...hospital.toObject(),
                videos: videos,
                videoCount: videos.length,
                followerCount: followerCount
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching hospital details',
            error: error.message
        });
    }
};

// @desc    Get coin acceptance settings
// @route   GET /api/auth/coin-acceptance
// @access  Private (Hospital/Clinic/Medical)
exports.getCoinAcceptanceSettings = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('coinAcceptancePercentage role name email');

        res.status(200).json({
            success: true,
            data: {
                coinAcceptancePercentage: user.coinAcceptancePercentage,
                role: user.role,
                name: user.name,
                email: user.email
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching coin acceptance settings',
            error: error.message
        });
    }
};

// @desc    Update coin acceptance percentage
// @route   PUT /api/auth/coin-acceptance
// @access  Private (Hospital/Clinic/Medical)
exports.updateCoinAcceptanceSettings = async (req, res) => {
    try {
        const { coinAcceptancePercentage } = req.body;

        // Validate percentage
        if (coinAcceptancePercentage === undefined || coinAcceptancePercentage === null) {
            return res.status(400).json({
                success: false,
                message: 'Please provide coin acceptance percentage'
            });
        }

        if (coinAcceptancePercentage < 0 || coinAcceptancePercentage > 100) {
            return res.status(400).json({
                success: false,
                message: 'Coin acceptance percentage must be between 0 and 100'
            });
        }

        const user = await User.findById(req.user._id);

        user.coinAcceptancePercentage = coinAcceptancePercentage;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Coin acceptance settings updated successfully',
            data: {
                coinAcceptancePercentage: user.coinAcceptancePercentage,
                role: user.role,
                name: user.name,
                email: user.email
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error updating coin acceptance settings',
            error: error.message
        });
    }
};

// @desc    Get hospitals by specialization
// @route   GET /api/auth/public/hospitals/specialization/:specialization
// @access  Public
exports.getHospitalsBySpecialization = async (req, res) => {
    try {
        const { specialization } = req.params;

        if (!specialization) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a specialization'
            });
        }

        // Find specialization by name
        const Specialization = require('../models/Specialization');
        const spec = await Specialization.findOne({ 
            name: { $regex: new RegExp(specialization, 'i') } 
        });

        if (!spec) {
            return res.status(200).json({
                success: true,
                count: 0,
                specialization: specialization,
                data: []
            });
        }

        const hospitals = await User.find({
            role: 'hospital',
            'hospitalDetails.specializations': spec._id
        }).populate('hospitalDetails.specializations', 'name description');

        res.status(200).json({
            success: true,
            count: hospitals.length,
            specialization: specialization,
            data: hospitals
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching hospitals by specialization',
            error: error.message
        });
    }
};

// @desc    Get clinics by specialization
// @route   GET /api/auth/public/clinics/specialization/:specialization
// @access  Public
exports.getClinicsBySpecialization = async (req, res) => {
    try {
        const { specialization } = req.params;

        if (!specialization) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a specialization'
            });
        }

        // Find specialization by name
        const Specialization = require('../models/Specialization');
        const spec = await Specialization.findOne({ 
            name: { $regex: new RegExp(specialization, 'i') } 
        });

        if (!spec) {
            return res.status(200).json({
                success: true,
                count: 0,
                specialization: specialization,
                data: []
            });
        }

        const clinics = await User.find({
            role: 'clinic',
            'clinicDetails.specialties': spec._id
        }).populate('clinicDetails.specialties', 'name description');

        res.status(200).json({
            success: true,
            count: clinics.length,
            specialization: specialization,
            data: clinics
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching clinics by specialization',
            error: error.message
        });
    }
};

// @desc    Get both hospitals and clinics by specialization
// @route   GET /api/auth/public/healthcare/specialization/:specialization
// @access  Public
exports.getHealthcareBySpecialization = async (req, res) => {
    try {
        const { specialization } = req.params;

        if (!specialization) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a specialization'
            });
        }

        // Find specialization by name
        const Specialization = require('../models/Specialization');
        const spec = await Specialization.findOne({ 
            name: { $regex: new RegExp(specialization, 'i') } 
        });

        if (!spec) {
            return res.status(200).json({
                success: true,
                totalCount: 0,
                specialization: specialization,
                hospitals: [],
                clinics: []
            });
        }

        const hospitals = await User.find({
            role: 'hospital',
            'hospitalDetails.specializations': spec._id
        }).populate('hospitalDetails.specializations', 'name description');

        const clinics = await User.find({
            role: 'clinic',
            'clinicDetails.specialties': spec._id
        }).populate('clinicDetails.specialties', 'name description');

        const combined = [...hospitals, ...clinics];

        res.status(200).json({
            success: true,
            totalCount: combined.length,
            hospitalsCount: hospitals.length,
            clinicsCount: clinics.length,
            specialization: specialization,
            data: {
                hospitals: hospitals,
                clinics: clinics,
                combined: combined
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching healthcare providers by specialization',
            error: error.message
        });
    }
};

// @desc    Get all doctors from all hospitals and clinics
// @route   GET /api/auth/public/all-doctors
// @access  Public
exports.getAllDoctors = async (req, res) => {
    try {
        const hospitals = await User.find({ role: 'hospital' }).select('name hospitalDetails.doctors address geoLocation');
        const clinics = await User.find({ role: 'clinic' }).select('name clinicDetails.doctors address geoLocation');

        let allDoctors = [];

        // Extract doctors from hospitals
        hospitals.forEach(hospital => {
            if (hospital.hospitalDetails?.doctors && hospital.hospitalDetails.doctors.length > 0) {
                hospital.hospitalDetails.doctors.forEach(doctor => {
                    allDoctors.push({
                        ...doctor.toObject(),
                        hospitalName: hospital.name,
                        hospitalId: hospital._id,
                        type: 'hospital',
                        address: hospital.address,
                        geoLocation: hospital.geoLocation
                    });
                });
            }
        });

        // Extract doctors from clinics
        clinics.forEach(clinic => {
            if (clinic.clinicDetails?.doctors && clinic.clinicDetails.doctors.length > 0) {
                clinic.clinicDetails.doctors.forEach(doctor => {
                    allDoctors.push({
                        ...doctor.toObject(),
                        clinicName: clinic.name,
                        clinicId: clinic._id,
                        type: 'clinic',
                        address: clinic.address,
                        geoLocation: clinic.geoLocation
                    });
                });
            }
        });

        res.status(200).json({
            success: true,
            count: allDoctors.length,
            data: allDoctors
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching all doctors',
            error: error.message
        });
    }
};

// @desc    Get doctors by hospital/clinic ID
// @route   GET /api/auth/public/doctors/:id
// @access  Public
exports.getDoctorsByProviderId = async (req, res) => {
    try {
        const { id } = req.params;

        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Hospital/Clinic not found'
            });
        }

        if (!['hospital', 'clinic'].includes(user.role)) {
            return res.status(400).json({
                success: false,
                message: 'This provider does not have doctors'
            });
        }

        const doctors = user.role === 'hospital' 
            ? user.hospitalDetails?.doctors || []
            : user.clinicDetails?.doctors || [];

        res.status(200).json({
            success: true,
            providerName: user.name,
            providerType: user.role,
            count: doctors.length,
            data: doctors
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching doctors',
            error: error.message
        });
    }
};

// @desc    Get doctors by specialization
// @route   GET /api/auth/public/doctors/specialization/:specialization
// @access  Public
exports.getDoctorsBySpecialization = async (req, res) => {
    try {
        const { specialization } = req.params;

        if (!specialization) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a specialization'
            });
        }

        // Find specialization by name or ObjectId
        const Specialization = require('../models/Specialization');
        let spec;
        
        // Check if it's a valid ObjectId
        if (specialization.match(/^[0-9a-fA-F]{24}$/)) {
            spec = await Specialization.findById(specialization);
        } else {
            // Search by name
            spec = await Specialization.findOne({ 
                name: { $regex: new RegExp(specialization, 'i') } 
            });
        }

        if (!spec) {
            return res.status(200).json({
                success: true,
                specialization: specialization,
                count: 0,
                data: [],
                message: 'No specialization found with this name'
            });
        }

        // Find hospitals and clinics, populate doctor specializations
        const hospitals = await User.find({ role: 'hospital' })
            .select('name hospitalDetails.doctors address geoLocation')
            .populate('hospitalDetails.doctors.specialization', 'name description image banner');
            
        const clinics = await User.find({ role: 'clinic' })
            .select('name clinicDetails.doctors address geoLocation')
            .populate('clinicDetails.doctors.specialization', 'name description image banner');

        let matchingDoctors = [];

        // Search in hospitals - Match by ObjectId
        hospitals.forEach(hospital => {
            if (hospital.hospitalDetails?.doctors && hospital.hospitalDetails.doctors.length > 0) {
                hospital.hospitalDetails.doctors.forEach(doctor => {
                    if (doctor.specialization && doctor.specialization._id && doctor.specialization._id.toString() === spec._id.toString()) {
                        matchingDoctors.push({
                            ...doctor.toObject(),
                            hospitalName: hospital.name,
                            hospitalId: hospital._id,
                            type: 'hospital',
                            address: hospital.address,
                            geoLocation: hospital.geoLocation
                        });
                    }
                });
            }
        });

        // Search in clinics - Match by ObjectId
        clinics.forEach(clinic => {
            if (clinic.clinicDetails?.doctors && clinic.clinicDetails.doctors.length > 0) {
                clinic.clinicDetails.doctors.forEach(doctor => {
                    if (doctor.specialization && doctor.specialization._id && doctor.specialization._id.toString() === spec._id.toString()) {
                        matchingDoctors.push({
                            ...doctor.toObject(),
                            clinicName: clinic.name,
                            clinicId: clinic._id,
                            type: 'clinic',
                            address: clinic.address,
                            geoLocation: clinic.geoLocation
                        });
                    }
                });
            }
        });

        res.status(200).json({
            success: true,
            searchedSpecialization: specialization,
            foundSpecialization: {
                id: spec._id,
                name: spec.name,
                description: spec.description
            },
            count: matchingDoctors.length,
            data: matchingDoctors
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching doctors by specialization',
            error: error.message
        });
    }
};




// const User = require('../models/User');
// const Admin = require('../models/Admin');
// const AppUser = require('../models/AppUser');
// const crypto = require('crypto');
// const { sendMail } = require('../utils/emailHelper');

// // ========== FORGOT PASSWORD WITH OTP (ALL ROLES) ==========
// const OTP_EXPIRY_MINUTES = 10;
// const otpStore = {};

// function getUserModelByRole(role) {
//   if (role === 'admin') return Admin;
//   if (role === 'appuser') return AppUser;
//   return User;
// }

// // @desc    Forgot password (send OTP)
// // @route   POST /api/auth/forgot-password
// // @access  Public
// exports.forgotPassword = async (req, res) => {
//   try {
//     const { email, role } = req.body;
//     if (!email || !role) {
//       return res.status(400).json({ success: false, message: 'Email and role are required' });
//     }
//     const Model = getUserModelByRole(role.toLowerCase());
//     const user = await Model.findOne({ email });
//     if (!user) {
//       return res.status(404).json({ success: false, message: 'User not found' });
//     }
//     const otp = Math.floor(100000 + Math.random() * 900000).toString();
//     const otpKey = `${role}:${email}`;
//     otpStore[otpKey] = {
//       otp,
//       expires: Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
//     };
//     await sendMail({
//       to: email,
//       subject: 'Your OTP for Password Reset',
//       text: `Your OTP is ${otp}. It is valid for ${OTP_EXPIRY_MINUTES} minutes.`
//     });
//     res.json({ success: true, message: 'OTP sent to email' });
//   } catch (error) {
//     res.status(500).json({ success: false, message: 'Error sending OTP', error: error.message });
//   }
// };

// // @desc    Verify OTP
// // @route   POST /api/auth/verify-otp
// // @access  Public
// exports.verifyOtp = async (req, res) => {
//   try {
//     const { email, role, otp } = req.body;
//     if (!email || !role || !otp) {
//       return res.status(400).json({ success: false, message: 'Email, role, and OTP are required' });
//     }
//     const otpKey = `${role}:${email}`;
//     const record = otpStore[otpKey];
//     if (!record || record.otp !== otp) {
//       return res.status(400).json({ success: false, message: 'Invalid OTP' });
//     }
//     if (Date.now() > record.expires) {
//       delete otpStore[otpKey];
//       return res.status(400).json({ success: false, message: 'OTP expired' });
//     }
//     otpStore[otpKey].verified = true;
//     res.json({ success: true, message: 'OTP verified' });
//   } catch (error) {
//     res.status(500).json({ success: false, message: 'Error verifying OTP', error: error.message });
//   }
// };

// // @desc    Reset password after OTP verification
// // @route   POST /api/auth/reset-password
// // @access  Public
// exports.resetPassword = async (req, res) => {
//   try {
//     const { email, role, newPassword } = req.body;
//     if (!email || !role || !newPassword) {
//       return res.status(400).json({ success: false, message: 'Email, role, and new password are required' });
//     }
//     const otpKey = `${role}:${email}`;
//     const record = otpStore[otpKey];
//     if (!record || !record.verified) {
//       return res.status(400).json({ success: false, message: 'OTP not verified' });
//     }
//     const Model = getUserModelByRole(role.toLowerCase());
//     const user = await Model.findOne({ email }).select('+password');
//     if (!user) {
//       return res.status(404).json({ success: false, message: 'User not found' });
//     }
//     user.password = newPassword;
//     await user.save();
//     delete otpStore[otpKey];
//     res.json({ success: true, message: 'Password reset successfully' });
//   } catch (error) {
//     res.status(500).json({ success: false, message: 'Error resetting password', error: error.message });
//   }
// };

// // @desc    Register user (Hospital/Clinic/Medical)
// // @route   POST /api/auth/signup
// // @access  Public
// exports.signup = async (req, res) => {
//     try {
//         const { 
//             name, 
//             email, 
//             password, 
//             phone, 
//             role, 
//             address,
//             accountDetails,
//             hospitalDetails,
//             clinicDetails,
//             medicalDetails 
//         } = req.body;

//         // Check if user already exists
//         const existingUser = await User.findOne({ email });
//         if (existingUser) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'User with this email already exists'
//             });
//         }

//         // Create user object based on role
//         const userData = {
//             name,
//             email,
//             password,
//             phone,
//             role,
//             address
//         };

//         // Add account details if provided
//         if (accountDetails) {
//             userData.accountDetails = accountDetails;
//         }

//         // Add role-specific details
//         switch (role) {
//             case 'hospital':
//                 userData.hospitalDetails = hospitalDetails;
//                 break;
//             case 'clinic':
//                 userData.clinicDetails = clinicDetails;
//                 break;
//             case 'medical':
//                 userData.medicalDetails = medicalDetails;
//                 break;
//         }

//         const user = await User.create(userData);

//         // Generate token
//         const token = user.getSignedJwtToken();

//         res.status(201).json({
//             success: true,
//             message: `${role.charAt(0).toUpperCase() + role.slice(1)} registered successfully`,
//             data: {
//                 user: {
//                     id: user._id,
//                     name: user.name,
//                     email: user.email,
//                     phone: user.phone,
//                     role: user.role,
//                     isVerified: user.isVerified,
//                     accountDetails: user.accountDetails
//                 },
//                 token
//             }
//         });

//     } catch (error) {
//         console.error('Signup error:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error in registration',
//             error: error.message
//         });
//     }
// };

// // @desc    Login user
// // @route   POST /api/auth/login
// // @access  Public
// exports.login = async (req, res) => {
//     try {
//         const { email, password, role } = req.body;

//         // Check if user exists
//         const user = await User.findOne({ email }).select('+password');
//         if (!user) {
//             return res.status(401).json({
//                 success: false,
//                 message: 'Invalid credentials'
//             });
//         }

//         // Check if role matches (if role is provided in login request)
//         if (role && user.role !== role) {
//             return res.status(401).json({
//                 success: false,
//                 message: `You are not registered as ${role}. Your account is registered as ${user.role}.`
//             });
//         }

//         // Check if account is active
//         if (!user.isActive) {
//             return res.status(401).json({
//                 success: false,
//                 message: 'Your account has been deactivated. Please contact admin.'
//             });
//         }

//         // Check password
//         const isMatch = await user.matchPassword(password);
//         if (!isMatch) {
//             return res.status(401).json({
//                 success: false,
//                 message: 'Invalid credentials'
//             });
//         }

//         // Generate token
//         const token = user.getSignedJwtToken();

//         res.status(200).json({
//             success: true,
//             message: 'Login successful',
//             data: {
//                 user: {
//                     id: user._id,
//                     name: user.name,
//                     email: user.email,
//                     phone: user.phone,
//                     role: user.role,
//                     isVerified: user.isVerified
//                 },
//                 token
//             }
//         });

//     } catch (error) {
//         console.error('Login error:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Error in login',
//             error: error.message
//         });
//     }
// };

// // @desc    Get current logged in user
// // @route   GET /api/auth/me
// // @access  Private
// exports.getMe = async (req, res) => {
//     try {
//         const user = await User.findById(req.user._id);

//         res.status(200).json({
//             success: true,
//             data: user
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching user details',
//             error: error.message
//         });
//     }
// };

// // @desc    Update user profile (Complete Profile Management)
// // @route   PUT /api/auth/update-profile
// // @access  Private
// exports.updateProfile = async (req, res) => {
//     try {
//         console.log('📥 Update Profile Request for user:', req.user._id);
//         console.log('📥 Request body:', JSON.stringify(req.body, null, 2));
        
//         const updateData = { ...req.body };
        
//         // Remove any undefined or null values
//         Object.keys(updateData).forEach(key => {
//             if (updateData[key] === undefined || updateData[key] === null) {
//                 delete updateData[key];
//             }
//         });

//         console.log('📝 Update data:', JSON.stringify(updateData, null, 2));

//         const user = await User.findByIdAndUpdate(
//             req.user._id,
//             { $set: updateData },
//             { 
//                 new: true, 
//                 runValidators: false, // Disable validators to avoid issues
//                 strict: false // Allow non-schema fields
//             }
//         );

//         if (!user) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'User not found'
//             });
//         }

//         console.log('✅ Profile updated successfully');

//         res.status(200).json({
//             success: true,
//             message: 'Profile updated successfully',
//             data: user
//         });
//     } catch (error) {
//         console.error('❌ Error updating profile:', error);
//         console.error('❌ Error message:', error.message);
//         console.error('❌ Error stack:', error.stack);
//         res.status(500).json({
//             success: false,
//             message: 'Error updating profile',
//             error: error.message,
//             details: error.toString()
//         });
//     }
// };

// // @desc    Update profile images (logo, banner, gallery)
// // @route   PUT /api/auth/update-images
// // @access  Private
// exports.updateImages = async (req, res) => {
//     try {
//         const { logo, banner, gallery, certificates } = req.body;

//         const updateData = {};

//         if (logo) updateData['images.logo'] = logo;
//         if (banner) updateData['images.banner'] = banner;
//         if (gallery) updateData['images.gallery'] = gallery;
//         if (certificates) updateData['images.certificates'] = certificates;

//         const user = await User.findByIdAndUpdate(
//             req.user._id,
//             { $set: updateData },
//             { new: true }
//         );

//         res.status(200).json({
//             success: true,
//             message: 'Images updated successfully',
//             data: user.images
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error updating images',
//             error: error.message
//         });
//     }
// };

// // @desc    Add image to gallery
// // @route   POST /api/auth/gallery
// // @access  Private
// exports.addToGallery = async (req, res) => {
//     try {
//         const { url, caption } = req.body;

//         if (!url) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Image URL is required'
//             });
//         }

//         const user = await User.findByIdAndUpdate(
//             req.user._id,
//             {
//                 $push: {
//                     'images.gallery': {
//                         url,
//                         caption: caption || '',
//                         uploadedAt: new Date()
//                     }
//                 }
//             },
//             { new: true }
//         );

//         res.status(200).json({
//             success: true,
//             message: 'Image added to gallery',
//             data: user.images.gallery
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error adding image to gallery',
//             error: error.message
//         });
//     }
// };

// // @desc    Remove image from gallery
// // @route   DELETE /api/auth/gallery/:imageId
// // @access  Private
// exports.removeFromGallery = async (req, res) => {
//     try {
//         const { imageId } = req.params;

//         const user = await User.findByIdAndUpdate(
//             req.user._id,
//             {
//                 $pull: {
//                     'images.gallery': { _id: imageId }
//                 }
//             },
//             { new: true }
//         );

//         res.status(200).json({
//             success: true,
//             message: 'Image removed from gallery',
//             data: user.images.gallery
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error removing image from gallery',
//             error: error.message
//         });
//     }
// };

// // @desc    Update business hours
// // @route   PUT /api/auth/business-hours
// // @access  Private
// exports.updateBusinessHours = async (req, res) => {
//     try {
//         const { businessHours } = req.body;

//         const user = await User.findByIdAndUpdate(
//             req.user._id,
//             { businessHours },
//             { new: true }
//         );

//         res.status(200).json({
//             success: true,
//             message: 'Business hours updated successfully',
//             data: user.businessHours
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error updating business hours',
//             error: error.message
//         });
//     }
// };

// // @desc    Update geo-location
// // @route   PUT /api/auth/geo-location
// // @access  Private
// exports.updateGeoLocation = async (req, res) => {
//     try {
//         const { coordinates, formattedAddress } = req.body;

//         if (!coordinates || !Array.isArray(coordinates) || coordinates.length !== 2) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide valid coordinates [longitude, latitude]'
//             });
//         }

//         const user = await User.findByIdAndUpdate(
//             req.user._id,
//             {
//                 geoLocation: {
//                     type: 'Point',
//                     coordinates,
//                     formattedAddress: formattedAddress || ''
//                 }
//             },
//             { new: true }
//         );

//         res.status(200).json({
//             success: true,
//             message: 'Geo-location updated successfully',
//             data: user.geoLocation
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error updating geo-location',
//             error: error.message
//         });
//     }
// };

// // @desc    Add/Update doctor (Hospital/Clinic)
// // @route   POST /api/auth/doctors
// // @access  Private (Hospital/Clinic)
// exports.addDoctor = async (req, res) => {
//     try {
//         const { role } = req.user;

//         if (!['hospital', 'clinic'].includes(role)) {
//             return res.status(403).json({
//                 success: false,
//                 message: 'Only hospitals and clinics can add doctors'
//             });
//         }

//         const doctorData = req.body;

//         const fieldPath = role === 'hospital' ? 'hospitalDetails.doctors' : 'clinicDetails.doctors';

//         const user = await User.findByIdAndUpdate(
//             req.user._id,
//             { $push: { [fieldPath]: doctorData } },
//             { new: true }
//         );

//         const doctors = role === 'hospital' ? user.hospitalDetails?.doctors : user.clinicDetails?.doctors;

//         res.status(200).json({
//             success: true,
//             message: 'Doctor added successfully',
//             data: doctors
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error adding doctor',
//             error: error.message
//         });
//     }
// };

// // @desc    Update doctor
// // @route   PUT /api/auth/doctors/:doctorId
// // @access  Private (Hospital/Clinic)
// exports.updateDoctor = async (req, res) => {
//     try {
//         const { role } = req.user;
//         const { doctorId } = req.params;
//         const updateData = req.body;

//         if (!['hospital', 'clinic'].includes(role)) {
//             return res.status(403).json({
//                 success: false,
//                 message: 'Only hospitals and clinics can update doctors'
//             });
//         }

//         const fieldPath = role === 'hospital' ? 'hospitalDetails.doctors' : 'clinicDetails.doctors';

//         // Build dynamic update object
//         const updateFields = {};
//         Object.keys(updateData).forEach(key => {
//             updateFields[`${fieldPath}.$.${key}`] = updateData[key];
//         });

//         const user = await User.findOneAndUpdate(
//             { _id: req.user._id, [`${fieldPath}._id`]: doctorId },
//             { $set: updateFields },
//             { new: true }
//         );

//         if (!user) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Doctor not found'
//             });
//         }

//         const doctors = role === 'hospital' ? user.hospitalDetails?.doctors : user.clinicDetails?.doctors;

//         res.status(200).json({
//             success: true,
//             message: 'Doctor updated successfully',
//             data: doctors
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error updating doctor',
//             error: error.message
//         });
//     }
// };

// // @desc    Remove doctor
// // @route   DELETE /api/auth/doctors/:doctorId
// // @access  Private (Hospital/Clinic)
// exports.removeDoctor = async (req, res) => {
//     try {
//         const { role } = req.user;
//         const { doctorId } = req.params;

//         if (!['hospital', 'clinic'].includes(role)) {
//             return res.status(403).json({
//                 success: false,
//                 message: 'Only hospitals and clinics can remove doctors'
//             });
//         }

//         const fieldPath = role === 'hospital' ? 'hospitalDetails.doctors' : 'clinicDetails.doctors';

//         const user = await User.findByIdAndUpdate(
//             req.user._id,
//             { $pull: { [fieldPath]: { _id: doctorId } } },
//             { new: true }
//         );

//         const doctors = role === 'hospital' ? user.hospitalDetails?.doctors : user.clinicDetails?.doctors;

//         res.status(200).json({
//             success: true,
//             message: 'Doctor removed successfully',
//             data: doctors
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error removing doctor',
//             error: error.message
//         });
//     }
// };

// // @desc    Get all doctors
// // @route   GET /api/auth/doctors
// // @access  Private (Hospital/Clinic)
// exports.getDoctors = async (req, res) => {
//     try {
//         const { role } = req.user;

//         if (!['hospital', 'clinic'].includes(role)) {
//             return res.status(403).json({
//                 success: false,
//                 message: 'Only hospitals and clinics have doctors'
//             });
//         }

//         const user = await User.findById(req.user._id);
//         const doctors = role === 'hospital' ? user.hospitalDetails?.doctors : user.clinicDetails?.doctors;

//         res.status(200).json({
//             success: true,
//             count: doctors?.length || 0,
//             data: doctors || []
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching doctors',
//             error: error.message
//         });
//     }
// };

// // @desc    Add specialty (Hospital)
// // @desc    Update contact numbers
// // @route   PUT /api/auth/contact-numbers
// // @access  Private
// exports.updateContactNumbers = async (req, res) => {
//     try {
//         const { contactNumbers } = req.body;

//         const user = await User.findByIdAndUpdate(
//             req.user._id,
//             { contactNumbers },
//             { new: true }
//         );

//         res.status(200).json({
//             success: true,
//             message: 'Contact numbers updated successfully',
//             data: user.contactNumbers
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error updating contact numbers',
//             error: error.message
//         });
//     }
// };

// // @desc    Change password
// // @route   PUT /api/auth/change-password
// // @access  Private
// exports.changePassword = async (req, res) => {
//     try {
//         const { currentPassword, newPassword, confirmPassword } = req.body;
//         if (!currentPassword || !newPassword || !confirmPassword) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'All fields are required'
//             });
//         }
//         if (newPassword !== confirmPassword) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'New password and confirm password do not match'
//             });
//         }

//         const user = await User.findById(req.user._id).select('+password');

//         // Check current password
//         const isMatch = await user.matchPassword(currentPassword);
//         if (!isMatch) {
//             return res.status(401).json({
//                 success: false,
//                 message: 'Current password is incorrect'
//             });
//         }

//         user.password = newPassword;
//         await user.save();

//         res.status(200).json({
//             success: true,
//             message: 'Password changed successfully'
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error changing password',
//             error: error.message
//         });
//     }
// };

// // @desc    Get all users by role
// // @route   GET /api/auth/users/:role
// // @access  Private (Admin only - can be extended)
// exports.getUsersByRole = async (req, res) => {
//     try {
//         const { role } = req.params;

//         if (!['hospital', 'clinic', 'medical'].includes(role)) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Invalid role specified'
//             });
//         }

//         const users = await User.find({ role });

//         res.status(200).json({
//             success: true,
//             count: users.length,
//             data: users
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching users',
//             error: error.message
//         });
//     }
// };

// // @desc    Get hospital/clinic/medical details by ID
// // @route   GET /api/auth/public/hospital/:id
// // @access  Public
// exports.getHospitalById = async (req, res) => {
//     try {
//         const { id } = req.params;

//         const hospital = await User.findById(id);

//         if (!hospital) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Hospital not found'
//             });
//         }

//         // Get all videos posted by this hospital
//         const Video = require('../models/Video');
//         const videos = await Video.find({ 
//             hospital_id: id,
//             publish_status: 'published'
//         })
//         .select('title description thumbnail video_url tags views_count likes_count comments_count published_at video_id')
//         .sort({ published_at: -1 });

//         // Get follower count
//         const HospitalFollow = require('../models/HospitalFollow');
//         const followerCount = await HospitalFollow.countDocuments({ hospital_id: id });

//         res.status(200).json({
//             success: true,
//             data: {
//                 ...hospital.toObject(),
//                 videos: videos,
//                 videoCount: videos.length,
//                 followerCount: followerCount
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching hospital details',
//             error: error.message
//         });
//     }
// };



// // @desc    Get coin acceptance settings
// // @route   GET /api/auth/coin-acceptance
// // @access  Private (Hospital/Clinic/Medical)
// exports.getCoinAcceptanceSettings = async (req, res) => {
//     try {
//         const user = await User.findById(req.user._id).select('coinAcceptancePercentage role name email');

//         res.status(200).json({
//             success: true,
//             data: {
//                 coinAcceptancePercentage: user.coinAcceptancePercentage,
//                 role: user.role,
//                 name: user.name,
//                 email: user.email
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching coin acceptance settings',
//             error: error.message
//         });
//     }
// };

// // @desc    Update coin acceptance percentage
// // @route   PUT /api/auth/coin-acceptance
// // @access  Private (Hospital/Clinic/Medical)
// exports.updateCoinAcceptanceSettings = async (req, res) => {
//     try {
//         const { coinAcceptancePercentage } = req.body;

//         // Validate percentage
//         if (coinAcceptancePercentage === undefined || coinAcceptancePercentage === null) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide coin acceptance percentage'
//             });
//         }

//         if (coinAcceptancePercentage < 0 || coinAcceptancePercentage > 100) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Coin acceptance percentage must be between 0 and 100'
//             });
//         }

//         const user = await User.findById(req.user._id);

//         user.coinAcceptancePercentage = coinAcceptancePercentage;
//         await user.save();

//         res.status(200).json({
//             success: true,
//             message: 'Coin acceptance settings updated successfully',
//             data: {
//                 coinAcceptancePercentage: user.coinAcceptancePercentage,
//                 role: user.role,
//                 name: user.name,
//                 email: user.email
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error updating coin acceptance settings',
//             error: error.message
//         });
//     }
// };

// // @desc    Get hospitals by specialization
// // @route   GET /api/auth/public/hospitals/specialization/:specialization
// // @access  Public
// exports.getHospitalsBySpecialization = async (req, res) => {
//     try {
//         const { specialization } = req.params;

//         if (!specialization) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide a specialization'
//             });
//         }

//         // Find specialization by name
//         const Specialization = require('../models/Specialization');
//         const spec = await Specialization.findOne({ 
//             name: { $regex: new RegExp(specialization, 'i') } 
//         });

//         if (!spec) {
//             return res.status(200).json({
//                 success: true,
//                 count: 0,
//                 specialization: specialization,
//                 data: []
//             });
//         }

//         const hospitals = await User.find({
//             role: 'hospital',
//             'hospitalDetails.specializations': spec._id
//         }).populate('hospitalDetails.specializations', 'name description');

//         res.status(200).json({
//             success: true,
//             count: hospitals.length,
//             specialization: specialization,
//             data: hospitals
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching hospitals by specialization',
//             error: error.message
//         });
//     }
// };

// // @desc    Get clinics by specialization
// // @route   GET /api/auth/public/clinics/specialization/:specialization
// // @access  Public
// exports.getClinicsBySpecialization = async (req, res) => {
//     try {
//         const { specialization } = req.params;

//         if (!specialization) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide a specialization'
//             });
//         }

//         // Find specialization by name
//         const Specialization = require('../models/Specialization');
//         const spec = await Specialization.findOne({ 
//             name: { $regex: new RegExp(specialization, 'i') } 
//         });

//         if (!spec) {
//             return res.status(200).json({
//                 success: true,
//                 count: 0,
//                 specialization: specialization,
//                 data: []
//             });
//         }

//         const clinics = await User.find({
//             role: 'clinic',
//             'clinicDetails.specialties': spec._id
//         }).populate('clinicDetails.specialties', 'name description');

//         res.status(200).json({
//             success: true,
//             count: clinics.length,
//             specialization: specialization,
//             data: clinics
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching clinics by specialization',
//             error: error.message
//         });
//     }
// };

// // @desc    Get both hospitals and clinics by specialization
// // @route   GET /api/auth/public/healthcare/specialization/:specialization
// // @access  Public
// exports.getHealthcareBySpecialization = async (req, res) => {
//     try {
//         const { specialization } = req.params;

//         if (!specialization) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide a specialization'
//             });
//         }

//         // Find specialization by name
//         const Specialization = require('../models/Specialization');
//         const spec = await Specialization.findOne({ 
//             name: { $regex: new RegExp(specialization, 'i') } 
//         });

//         if (!spec) {
//             return res.status(200).json({
//                 success: true,
//                 totalCount: 0,
//                 specialization: specialization,
//                 hospitals: [],
//                 clinics: []
//             });
//         }

//         const hospitals = await User.find({
//             role: 'hospital',
//             'hospitalDetails.specializations': spec._id
//         }).populate('hospitalDetails.specializations', 'name description');

//         const clinics = await User.find({
//             role: 'clinic',
//             'clinicDetails.specialties': spec._id
//         }).populate('clinicDetails.specialties', 'name description');

//         const combined = [...hospitals, ...clinics];

//         res.status(200).json({
//             success: true,
//             totalCount: combined.length,
//             hospitalsCount: hospitals.length,
//             clinicsCount: clinics.length,
//             specialization: specialization,
//             data: {
//                 hospitals: hospitals,
//                 clinics: clinics,
//                 combined: combined
//             }
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching healthcare providers by specialization',
//             error: error.message
//         });
//     }
// };

// // @desc    Get all doctors from all hospitals and clinics
// // @route   GET /api/auth/public/all-doctors
// // @access  Public
// exports.getAllDoctors = async (req, res) => {
//     try {
//         const hospitals = await User.find({ role: 'hospital' }).select('name hospitalDetails.doctors address geoLocation');
//         const clinics = await User.find({ role: 'clinic' }).select('name clinicDetails.doctors address geoLocation');

//         let allDoctors = [];

//         // Extract doctors from hospitals
//         hospitals.forEach(hospital => {
//             if (hospital.hospitalDetails?.doctors && hospital.hospitalDetails.doctors.length > 0) {
//                 hospital.hospitalDetails.doctors.forEach(doctor => {
//                     allDoctors.push({
//                         ...doctor.toObject(),
//                         hospitalName: hospital.name,
//                         hospitalId: hospital._id,
//                         type: 'hospital',
//                         address: hospital.address,
//                         geoLocation: hospital.geoLocation
//                     });
//                 });
//             }
//         });

//         // Extract doctors from clinics
//         clinics.forEach(clinic => {
//             if (clinic.clinicDetails?.doctors && clinic.clinicDetails.doctors.length > 0) {
//                 clinic.clinicDetails.doctors.forEach(doctor => {
//                     allDoctors.push({
//                         ...doctor.toObject(),
//                         clinicName: clinic.name,
//                         clinicId: clinic._id,
//                         type: 'clinic',
//                         address: clinic.address,
//                         geoLocation: clinic.geoLocation
//                     });
//                 });
//             }
//         });

//         res.status(200).json({
//             success: true,
//             count: allDoctors.length,
//             data: allDoctors
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching all doctors',
//             error: error.message
//         });
//     }
// };

// // @desc    Get doctors by hospital/clinic ID
// // @route   GET /api/auth/public/doctors/:id
// // @access  Public
// exports.getDoctorsByProviderId = async (req, res) => {
//     try {
//         const { id } = req.params;

//         const user = await User.findById(id);

//         if (!user) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Hospital/Clinic not found'
//             });
//         }

//         if (!['hospital', 'clinic'].includes(user.role)) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'This provider does not have doctors'
//             });
//         }

//         const doctors = user.role === 'hospital' 
//             ? user.hospitalDetails?.doctors || []
//             : user.clinicDetails?.doctors || [];

//         res.status(200).json({
//             success: true,
//             providerName: user.name,
//             providerType: user.role,
//             count: doctors.length,
//             data: doctors
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching doctors',
//             error: error.message
//         });
//     }
// };

// // @desc    Get doctors by specialization
// // @route   GET /api/auth/public/doctors/specialization/:specialization
// // @access  Public
// exports.getDoctorsBySpecialization = async (req, res) => {
//     try {
//         const { specialization } = req.params;

//         if (!specialization) {
//             return res.status(400).json({
//                 success: false,
//                 message: 'Please provide a specialization'
//             });
//         }

//         const hospitals = await User.find({ role: 'hospital' }).select('name hospitalDetails.doctors address geoLocation');
//         const clinics = await User.find({ role: 'clinic' }).select('name clinicDetails.doctors address geoLocation');

//         let matchingDoctors = [];

//         // Search in hospitals
//         hospitals.forEach(hospital => {
//             if (hospital.hospitalDetails?.doctors && hospital.hospitalDetails.doctors.length > 0) {
//                 hospital.hospitalDetails.doctors.forEach(doctor => {
//                     if (doctor.specialization && doctor.specialization.match(new RegExp(specialization, 'i'))) {
//                         matchingDoctors.push({
//                             ...doctor.toObject(),
//                             hospitalName: hospital.name,
//                             hospitalId: hospital._id,
//                             type: 'hospital',
//                             address: hospital.address,
//                             geoLocation: hospital.geoLocation
//                         });
//                     }
//                 });
//             }
//         });

//         // Search in clinics
//         clinics.forEach(clinic => {
//             if (clinic.clinicDetails?.doctors && clinic.clinicDetails.doctors.length > 0) {
//                 clinic.clinicDetails.doctors.forEach(doctor => {
//                     if (doctor.specialization && doctor.specialization.match(new RegExp(specialization, 'i'))) {
//                         matchingDoctors.push({
//                             ...doctor.toObject(),
//                             clinicName: clinic.name,
//                             clinicId: clinic._id,
//                             type: 'clinic',
//                             address: clinic.address,
//                             geoLocation: clinic.geoLocation
//                         });
//                     }
//                 });
//             }
//         });

//         res.status(200).json({
//             success: true,
//             specialization: specialization,
//             count: matchingDoctors.length,
//             data: matchingDoctors
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             message: 'Error fetching doctors by specialization',
//             error: error.message
//         });
//     }
// };



