const Specialization = require('../models/Specialization');
const User = require('../models/User');

// Create specialization (Admin only)
exports.createSpecialization = async (req, res) => {
  try {
    console.log('=== CREATE SPECIALIZATION ===');
    console.log('Body:', req.body);
    console.log('Files:', req.files);
    
    const { name, description, isActive } = req.body;
    
    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: 'Name is required' });
    }

    const specializationData = { 
      name: name.trim(), 
      description: description ? description.trim() : '',
      isActive: isActive === 'true' || isActive === true || isActive === undefined
    };
    
    // Add image and banner if uploaded
    if (req.files) {
      if (req.files.image && req.files.image[0]) {
        // Normalize path - convert backslashes to forward slashes
        specializationData.image = req.files.image[0].path.replace(/\\/g, '/');
      }
      if (req.files.banner && req.files.banner[0]) {
        // Normalize path - convert backslashes to forward slashes
        specializationData.banner = req.files.banner[0].path.replace(/\\/g, '/');
      }
    }

    console.log('Creating specialization with data:', specializationData);
    const specialization = await Specialization.create(specializationData);
    console.log('Specialization created successfully:', specialization._id);
    
    // Normalize paths and return
    const specObj = specialization.toObject();
    if (specObj.image) {
      specObj.image = specObj.image.replace(/\\/g, '/');
      console.log('✅ Image path normalized:', specObj.image);
    }
    if (specObj.banner) {
      specObj.banner = specObj.banner.replace(/\\/g, '/');
      console.log('✅ Banner path normalized:', specObj.banner);
    }
    
    res.status(201).json({ success: true, data: specObj });
  } catch (err) {
    console.error('Error creating specialization:', err);
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: 'Specialization already exists' });
    }
    res.status(400).json({ success: false, message: err.message });
  }
};

// Get all specializations (Public - for admin, get all; for public, get only active)
exports.getAllSpecializations = async (req, res) => {
  try {
    // Check if it's an admin request (has admin token)
    const isAdmin = req.admin ? true : false;
    
    // Admin gets all specializations, public gets only active ones
    const query = isAdmin ? {} : { isActive: true };
    const specializations = await Specialization.find(query).sort({ name: 1 });
    
    // Normalize paths - convert backslashes to forward slashes for URLs
    const normalizedSpecs = specializations.map(spec => {
      const specObj = spec.toObject();
      if (specObj.image) {
        specObj.image = specObj.image.replace(/\\/g, '/');
      }
      if (specObj.banner) {
        specObj.banner = specObj.banner.replace(/\\/g, '/');
      }
      return specObj;
    });
    
    res.status(200).json({ success: true, count: normalizedSpecs.length, data: normalizedSpecs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get single specialization by ID (Public)
exports.getSpecializationById = async (req, res) => {
  try {
    const specialization = await Specialization.findById(req.params.id);
    if (!specialization) {
      return res.status(404).json({ success: false, message: 'Specialization not found' });
    }
    
    // Normalize paths
    const specObj = specialization.toObject();
    if (specObj.image) {
      specObj.image = specObj.image.replace(/\\/g, '/');
    }
    if (specObj.banner) {
      specObj.banner = specObj.banner.replace(/\\/g, '/');
    }
    
    res.status(200).json({ success: true, data: specObj });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Update specialization (Admin only)
exports.updateSpecialization = async (req, res) => {
  try {
    console.log('=== UPDATE SPECIALIZATION ===');
    console.log('ID:', req.params.id);
    console.log('Body:', req.body);
    console.log('Files:', req.files);
    
    const { name, description, isActive } = req.body;
    
    // Validate name if provided
    if (name !== undefined && name.trim() === '') {
      return res.status(400).json({ success: false, message: 'Name cannot be empty' });
    }
    
    const updateData = {};
    
    // Only add fields that are present in the request
    if (name !== undefined) {
      updateData.name = name.trim();
    }
    if (description !== undefined) {
      updateData.description = description.trim();
    }
    if (isActive !== undefined) {
      // Convert string boolean to actual boolean
      updateData.isActive = isActive === 'true' || isActive === true;
    }
    
    // Add new image and banner if uploaded
    if (req.files) {
      if (req.files.image && req.files.image[0]) {
        // Normalize path - convert backslashes to forward slashes
        updateData.image = req.files.image[0].path.replace(/\\/g, '/');
        console.log('New image (normalized):', updateData.image);
      }
      if (req.files.banner && req.files.banner[0]) {
        // Normalize path - convert backslashes to forward slashes
        updateData.banner = req.files.banner[0].path.replace(/\\/g, '/');
        console.log('New banner (normalized):', updateData.banner);
      }
    }
    
    console.log('Update data:', updateData);
    
    const specialization = await Specialization.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );
    
    if (!specialization) {
      console.log('Specialization not found with ID:', req.params.id);
      return res.status(404).json({ success: false, message: 'Specialization not found' });
    }
    
    // Normalize paths and return
    const specObj = specialization.toObject();
    if (specObj.image) {
      specObj.image = specObj.image.replace(/\\/g, '/');
      console.log('✅ Updated image path normalized:', specObj.image);
    }
    if (specObj.banner) {
      specObj.banner = specObj.banner.replace(/\\/g, '/');
      console.log('✅ Updated banner path normalized:', specObj.banner);
    }
    
    console.log('Specialization updated successfully:', specialization._id);
    res.status(200).json({ success: true, data: specObj });
  } catch (err) {
    console.error('Error updating specialization:', err);
    res.status(400).json({ success: false, message: err.message });
  }
};

// Delete specialization (Admin only)
exports.deleteSpecialization = async (req, res) => {
  try {
    const specialization = await Specialization.findByIdAndDelete(req.params.id);
    
    if (!specialization) {
      return res.status(404).json({ success: false, message: 'Specialization not found' });
    }
    
    res.status(200).json({ success: true, message: 'Specialization deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get all hospitals by specialization ID
exports.getHospitalsBySpecializationId = async (req, res) => {
  try {
    const { id } = req.params;
    
    const hospitals = await User.find({
      role: 'hospital',
      'hospitalDetails.specializations': id
    }).select('name email phone address images description hospitalDetails geoLocation');
    
    res.status(200).json({ 
      success: true, 
      count: hospitals.length, 
      data: hospitals 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get all clinics by specialization ID
exports.getClinicsBySpecializationId = async (req, res) => {
  try {
    const { id } = req.params;
    
    const clinics = await User.find({
      role: 'clinic',
      'clinicDetails.specialties': id
    }).select('name email phone address images description clinicDetails geoLocation');
    
    res.status(200).json({ 
      success: true, 
      count: clinics.length, 
      data: clinics 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get all doctors from hospitals with specialization ID
exports.getDoctorsBySpecializationId = async (req, res) => {
  try {
    const { id } = req.params;
    
    const hospitals = await User.find({
      role: 'hospital',
      'hospitalDetails.specializations': id
    }).select('name hospitalDetails.doctors address phone');
    
    const clinics = await User.find({
      role: 'clinic',
      'clinicDetails.specialties': id
    }).select('name clinicDetails.doctors address phone');
    
    let allDoctors = [];
    
    // Extract doctors from hospitals
    hospitals.forEach(hospital => {
      if (hospital.hospitalDetails && hospital.hospitalDetails.doctors) {
        hospital.hospitalDetails.doctors.forEach(doctor => {
          if (doctor.isActive) {
            allDoctors.push({
              ...doctor.toObject(),
              hospitalName: hospital.name,
              hospitalAddress: hospital.address,
              hospitalPhone: hospital.phone,
              type: 'hospital'
            });
          }
        });
      }
    });
    
    // Extract doctors from clinics
    clinics.forEach(clinic => {
      if (clinic.clinicDetails && clinic.clinicDetails.doctors) {
        clinic.clinicDetails.doctors.forEach(doctor => {
          if (doctor.isActive) {
            allDoctors.push({
              ...doctor.toObject(),
              clinicName: clinic.name,
              clinicAddress: clinic.address,
              clinicPhone: clinic.phone,
              type: 'clinic'
            });
          }
        });
      }
    });
    
    res.status(200).json({ 
      success: true, 
      count: allDoctors.length, 
      data: allDoctors 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


// const Specialization = require('../models/Specialization');
// const User = require('../models/User');

// // Create specialization (Admin only)
// exports.createSpecialization = async (req, res) => {
//   try {
//     const { name, description } = req.body;
    
//     if (!name) {
//       return res.status(400).json({ success: false, message: 'Name is required' });
//     }

//     const specializationData = { name, description };
    
//     // Add image and banner if uploaded
//     if (req.files) {
//       if (req.files.image) {
//         specializationData.image = req.files.image[0].path;
//       }
//       if (req.files.banner) {
//         specializationData.banner = req.files.banner[0].path;
//       }
//     }

//     const specialization = await Specialization.create(specializationData);
//     res.status(201).json({ success: true, data: specialization });
//   } catch (err) {
//     if (err.code === 11000) {
//       return res.status(400).json({ success: false, message: 'Specialization already exists' });
//     }
//     res.status(400).json({ success: false, message: err.message });
//   }
// };

// // Get all specializations (Public)
// exports.getAllSpecializations = async (req, res) => {
//   try {
//     const specializations = await Specialization.find({ isActive: true }).sort({ name: 1 });
//     res.status(200).json({ success: true, count: specializations.length, data: specializations });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// // Get single specialization by ID (Public)
// exports.getSpecializationById = async (req, res) => {
//   try {
//     const specialization = await Specialization.findById(req.params.id);
//     if (!specialization) {
//       return res.status(404).json({ success: false, message: 'Specialization not found' });
//     }
//     res.status(200).json({ success: true, data: specialization });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// // Update specialization (Admin only)
// exports.updateSpecialization = async (req, res) => {
//   try {
//     const updateData = { ...req.body };
    
//     // Add new image and banner if uploaded
//     if (req.files) {
//       if (req.files.image) {
//         updateData.image = req.files.image[0].path;
//       }
//       if (req.files.banner) {
//         updateData.banner = req.files.banner[0].path;
//       }
//     }
    
//     const specialization = await Specialization.findByIdAndUpdate(
//       req.params.id,
//       updateData,
//       { new: true, runValidators: true }
//     );
    
//     if (!specialization) {
//       return res.status(404).json({ success: false, message: 'Specialization not found' });
//     }
    
//     res.status(200).json({ success: true, data: specialization });
//   } catch (err) {
//     res.status(400).json({ success: false, message: err.message });
//   }
// };

// // Delete specialization (Admin only)
// exports.deleteSpecialization = async (req, res) => {
//   try {
//     const specialization = await Specialization.findByIdAndDelete(req.params.id);
    
//     if (!specialization) {
//       return res.status(404).json({ success: false, message: 'Specialization not found' });
//     }
    
//     res.status(200).json({ success: true, message: 'Specialization deleted successfully' });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// // Get all hospitals by specialization ID
// exports.getHospitalsBySpecializationId = async (req, res) => {
//   try {
//     const { id } = req.params;
    
//     const hospitals = await User.find({
//       role: 'hospital',
//       'hospitalDetails.specializations': id
//     }).select('name email phone address images description hospitalDetails geoLocation');
    
//     res.status(200).json({ 
//       success: true, 
//       count: hospitals.length, 
//       data: hospitals 
//     });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// // Get all clinics by specialization ID
// exports.getClinicsBySpecializationId = async (req, res) => {
//   try {
//     const { id } = req.params;
    
//     const clinics = await User.find({
//       role: 'clinic',
//       'clinicDetails.specialties': id
//     }).select('name email phone address images description clinicDetails geoLocation');
    
//     res.status(200).json({ 
//       success: true, 
//       count: clinics.length, 
//       data: clinics 
//     });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// // Get all doctors from hospitals with specialization ID
// exports.getDoctorsBySpecializationId = async (req, res) => {
//   try {
//     const { id } = req.params;
    
//     const hospitals = await User.find({
//       role: 'hospital',
//       'hospitalDetails.specializations': id
//     }).select('name hospitalDetails.doctors address phone');
    
//     const clinics = await User.find({
//       role: 'clinic',
//       'clinicDetails.specialties': id
//     }).select('name clinicDetails.doctors address phone');
    
//     let allDoctors = [];
    
//     // Extract doctors from hospitals
//     hospitals.forEach(hospital => {
//       if (hospital.hospitalDetails && hospital.hospitalDetails.doctors) {
//         hospital.hospitalDetails.doctors.forEach(doctor => {
//           if (doctor.isActive) {
//             allDoctors.push({
//               ...doctor.toObject(),
//               hospitalName: hospital.name,
//               hospitalAddress: hospital.address,
//               hospitalPhone: hospital.phone,
//               type: 'hospital'
//             });
//           }
//         });
//       }
//     });
    
//     // Extract doctors from clinics
//     clinics.forEach(clinic => {
//       if (clinic.clinicDetails && clinic.clinicDetails.doctors) {
//         clinic.clinicDetails.doctors.forEach(doctor => {
//           if (doctor.isActive) {
//             allDoctors.push({
//               ...doctor.toObject(),
//               clinicName: clinic.name,
//               clinicAddress: clinic.address,
//               clinicPhone: clinic.phone,
//               type: 'clinic'
//             });
//           }
//         });
//       }
//     });
    
//     res.status(200).json({ 
//       success: true, 
//       count: allDoctors.length, 
//       data: allDoctors 
//     });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };
