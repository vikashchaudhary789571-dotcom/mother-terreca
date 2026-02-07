const FreeCamp = require('../models/FreeCamp');
const AppUser = require('../models/AppUser');

// Create a new free camp (with images)
exports.createCamp = async (req, res) => {
  try {
    console.log('🏕️ Create Camp Request Body:', req.body);
    console.log('🏕️ Request User:', req.user);
    console.log('🏕️ Request Files:', req.files);

    let images = [];
    if (req.files && req.files.length > 0) {
      images = req.files.map(file => 'uploads/camps/' + file.filename);
    }

    // 🔧 FIX: registrations ko req.body se ignore karo
    const { registrations, ...campData } = req.body;

    // Ensure hospitalId is present - if not in body, use authenticated user's ID
    if (!campData.hospitalId && req.user && req.user._id) {
      campData.hospitalId = req.user._id;
      console.log('✅ Using authenticated user ID as hospitalId:', campData.hospitalId);
    }

    console.log('📋 Final camp data to create:', campData);

    const camp = await FreeCamp.create({
      ...campData,
      images,
      createdBy: req.user._id,
      registrations: [] // ensure clean empty array
    });

    console.log('✅ Camp created successfully:', camp._id);
    res.status(201).json({ success: true, data: camp });
  } catch (err) {
    console.error('❌ Error creating camp:', err.message);
    console.error('❌ Error details:', err);
    res.status(400).json({ success: false, message: err.message });
  }
};

// Get all free camps
exports.getAllCamps = async (req, res) => {
  try {
    const camps = await FreeCamp.find()
      .populate('hospitalId', 'name')
      .populate('specializations', 'name description')
       .sort({ date: 1 });

    res.status(200).json({ success: true, data: camps });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get free camps by specialization
exports.getCampsBySpecialization = async (req, res) => {
  try {
    const { specializationId } = req.params;

    const camps = await FreeCamp.find({ 
      specializations: specializationId,
      isActive: true 
    })
      .populate('hospitalId', 'name email phone')
      .populate('specializations', 'name description')
      .sort({ date: 1 });

    res.status(200).json({ 
      success: true, 
      count: camps.length,
      data: camps 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get single camp by ID
exports.getCampById = async (req, res) => {
  try {
    const camp = await FreeCamp.findById(req.params.id)
      .populate('hospitalId', 'name')
      .populate('specializations', 'name description')
      .populate('registrations.user', 'name email phone referralCode');

    if (!camp) {
      return res.status(404).json({ success: false, message: 'Camp not found' });
    }

    res.status(200).json({ success: true, data: camp });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get registered patients for a camp (Admin/Hospital)
exports.getCampRegistrations = async (req, res) => {
  try {
    const camp = await FreeCamp.findById(req.params.id)
      .select('name date location registrations')
      .populate('registrations.user', 'name email phone referralCode');

    if (!camp) {
      return res.status(404).json({ success: false, message: 'Camp not found' });
    }

    res.status(200).json({ 
      success: true, 
      campName: camp.name,
      campDate: camp.date,
      campLocation: camp.location,
      totalRegistrations: camp.registrations.length,
      registrations: camp.registrations 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Update camp (with images)
exports.updateCamp = async (req, res) => {
  try {
    let updateData = { ...req.body };

    if (req.files && req.files.length > 0) {
      updateData.images = req.files.map(
        file => 'uploads/camps/' + file.filename
      );
    }

    const camp = await FreeCamp.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    if (!camp) {
      return res.status(404).json({ success: false, message: 'Camp not found' });
    }

    res.status(200).json({ success: true, data: camp });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// Delete camp
exports.deleteCamp = async (req, res) => {
  try {
    const camp = await FreeCamp.findByIdAndDelete(req.params.id);

    if (!camp) {
      return res.status(404).json({ success: false, message: 'Camp not found' });
    }

    res.status(200).json({ success: true, message: 'Camp deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// App user register for a camp (with details)
exports.registerForCamp = async (req, res) => {
  try {
    const camp = await FreeCamp.findById(req.params.id);

    if (!camp) {
      return res.status(404).json({ success: false, message: 'Camp not found' });
    }

    // Check if already registered
    const alreadyRegistered = camp.registrations.some(
      r => r.user && r.user.toString() === req.user._id.toString()
    );

    if (alreadyRegistered) {
      return res.status(400).json({
        success: false,
        message: 'Already registered for this camp'
      });
    }

    // Get registration details from body
    const { name, number, age, gender, disease, city, pincode } = req.body;

    console.log('Registration data received:', { name, number, age, gender, disease, city, pincode });

    if (!name || !number || !age || !gender || !disease || !city || !pincode) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required: name, number, age, gender, disease, city, pincode'
      });
    }

    const registrationData = {
      user: req.user._id,
      name: String(name),
      number: String(number),
      age: Number(age),
      gender: String(gender),
      disease: String(disease),
      city: String(city),
      pincode: String(pincode)
    };

    console.log('Pushing registration:', registrationData);

    camp.registrations.push(registrationData);

    await camp.save();

    res.status(200).json({
      success: true,
      message: 'Registered for camp'
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


// App user - get all active free camps
exports.getAllActiveCampsForAppUser = async (req, res) => {
  try {
    const camps = await FreeCamp.find({ isActive: true })
      .select('-registrations') // registrations hide
      .sort({ date: 1 });

    res.status(200).json({
      success: true,
      data: camps
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// App user - get camps where user is registered
exports.getRegisteredCampsForAppUser = async (req, res) => {
  try {
    const camps = await FreeCamp.find({
      'registrations.user': req.user._id
    }).select('name date location registrations');

    // sirf current user ki registration details
    const result = camps.map(camp => {
      const reg = camp.registrations.find(
        r => r.user.toString() === req.user._id.toString()
      );

      return {
        campId: camp._id,
        name: camp.name,
        date: camp.date,
        location: camp.location,
        registrationDetails: reg
      };
    });

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};


exports.getSingleCampForAppUser = async (req, res) => {
  try {
    const camp = await FreeCamp.findById(req.params.id);

    if (!camp) {
      return res.status(404).json({
        success: false,
        message: 'Camp not found'
      });
    }

    const isRegistered = camp.registrations.some(
      r => r.user && r.user.toString() === req.user._id.toString()
    );

    res.status(200).json({
      success: true,
      data: {
        ...camp.toObject(),
        isRegistered
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};


exports.unregisterFromCamp = async (req, res) => {
  try {
    const camp = await FreeCamp.findById(req.params.id);

    if (!camp) {
      return res.status(404).json({
        success: false,
        message: 'Camp not found'
      });
    }

    camp.registrations = camp.registrations.filter(
      r => r.user.toString() !== req.user._id.toString()
    );

    await camp.save();

    res.status(200).json({
      success: true,
      message: 'Unregistered successfully'
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};




// const FreeCamp = require('../models/FreeCamp');
// const AppUser = require('../models/AppUser');

// // Create a new free camp (with images)
// exports.createCamp = async (req, res) => {
//   try {
//     let images = [];
//     if (req.files && req.files.length > 0) {
//       images = req.files.map(file => 'uploads/camps/' + file.filename);
//     }

//     // 🔧 FIX: registrations ko req.body se ignore karo
//     const { registrations, ...campData } = req.body;

//     const camp = await FreeCamp.create({
//       ...campData,
//       images,
//       createdBy: req.user._id,
//       registrations: [] // ensure clean empty array
//     });

//     res.status(201).json({ success: true, data: camp });
//   } catch (err) {
//     res.status(400).json({ success: false, message: err.message });
//   }
// };

// // Get all free camps
// exports.getAllCamps = async (req, res) => {
//   try {
//     const camps = await FreeCamp.find()
//       .populate('hospitalId', 'name')
//       .sort({ date: 1 });

//     res.status(200).json({ success: true, data: camps });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// // Get single camp by ID
// exports.getCampById = async (req, res) => {
//   try {
//     const camp = await FreeCamp.findById(req.params.id)
//       .populate('hospitalId', 'name');

//     if (!camp) {
//       return res.status(404).json({ success: false, message: 'Camp not found' });
//     }

//     res.status(200).json({ success: true, data: camp });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// // Update camp (with images)
// exports.updateCamp = async (req, res) => {
//   try {
//     let updateData = { ...req.body };

//     if (req.files && req.files.length > 0) {
//       updateData.images = req.files.map(
//         file => 'uploads/camps/' + file.filename
//       );
//     }

//     const camp = await FreeCamp.findByIdAndUpdate(
//       req.params.id,
//       updateData,
//       { new: true }
//     );

//     if (!camp) {
//       return res.status(404).json({ success: false, message: 'Camp not found' });
//     }

//     res.status(200).json({ success: true, data: camp });
//   } catch (err) {
//     res.status(400).json({ success: false, message: err.message });
//   }
// };

// // Delete camp
// exports.deleteCamp = async (req, res) => {
//   try {
//     const camp = await FreeCamp.findByIdAndDelete(req.params.id);

//     if (!camp) {
//       return res.status(404).json({ success: false, message: 'Camp not found' });
//     }

//     res.status(200).json({ success: true, message: 'Camp deleted' });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };

// // App user register for a camp (with details)
// exports.registerForCamp = async (req, res) => {
//   try {
//     const camp = await FreeCamp.findById(req.params.id);

//     if (!camp) {
//       return res.status(404).json({ success: false, message: 'Camp not found' });
//     }

//     // Check if already registered
//     const alreadyRegistered = camp.registrations.some(
//       r => r.user && r.user.toString() === req.user._id.toString()
//     );

//     if (alreadyRegistered) {
//       return res.status(400).json({
//         success: false,
//         message: 'Already registered for this camp'
//       });
//     }

//     // Get registration details from body
//     const { name, number, age, gender, disease } = req.body;

//     if (!name || !number || !age || !gender) {
//       return res.status(400).json({
//         success: false,
//         message: 'Name, number, age, and gender are required'
//       });
//     }

//     camp.registrations.push({
//       user: req.user._id,
//       name,
//       number,
//       age,
//       gender,
//       disease
//     });

//     await camp.save();

//     res.status(200).json({
//       success: true,
//       message: 'Registered for camp'
//     });
//   } catch (err) {
//     res.status(500).json({ success: false, message: err.message });
//   }
// };


// // App user - get all active free camps
// exports.getAllActiveCampsForAppUser = async (req, res) => {
//   try {
//     const camps = await FreeCamp.find({ isActive: true })
//       .select('-registrations') // registrations hide
//       .sort({ date: 1 });

//     res.status(200).json({
//       success: true,
//       data: camps
//     });
//   } catch (err) {
//     res.status(500).json({
//       success: false,
//       message: err.message
//     });
//   }
// };

// // App user - get camps where user is registered
// exports.getRegisteredCampsForAppUser = async (req, res) => {
//   try {
//     const camps = await FreeCamp.find({
//       'registrations.user': req.user._id
//     }).select('name date location registrations');

//     // sirf current user ki registration details
//     const result = camps.map(camp => {
//       const reg = camp.registrations.find(
//         r => r.user.toString() === req.user._id.toString()
//       );

//       return {
//         campId: camp._id,
//         name: camp.name,
//         date: camp.date,
//         location: camp.location,
//         registrationDetails: reg
//       };
//     });

//     res.status(200).json({
//       success: true,
//       data: result
//     });
//   } catch (err) {
//     res.status(500).json({
//       success: false,
//       message: err.message
//     });
//   }
// };


// exports.getSingleCampForAppUser = async (req, res) => {
//   try {
//     const camp = await FreeCamp.findById(req.params.id);

//     if (!camp) {
//       return res.status(404).json({
//         success: false,
//         message: 'Camp not found'
//       });
//     }

//     const isRegistered = camp.registrations.some(
//       r => r.user && r.user.toString() === req.user._id.toString()
//     );

//     res.status(200).json({
//       success: true,
//       data: {
//         ...camp.toObject(),
//         isRegistered
//       }
//     });
//   } catch (err) {
//     res.status(500).json({
//       success: false,
//       message: err.message
//     });
//   }
// };


// exports.unregisterFromCamp = async (req, res) => {
//   try {
//     const camp = await FreeCamp.findById(req.params.id);

//     if (!camp) {
//       return res.status(404).json({
//         success: false,
//         message: 'Camp not found'
//       });
//     }

//     camp.registrations = camp.registrations.filter(
//       r => r.user.toString() !== req.user._id.toString()
//     );

//     await camp.save();

//     res.status(200).json({
//       success: true,
//       message: 'Unregistered successfully'
//     });
//   } catch (err) {
//     res.status(500).json({
//       success: false,
//       message: err.message
//     });
//   }
// };

