const express = require('express');
const router = express.Router();

const freeCampController = require('../controllers/freeCampController');
const { protect } = require('../middlewares/auth');
const { protectAppUser } = require('../middlewares/appUserAuth');
const { uploadCampImages } = require('../middlewares/freeCampUpload');


// CRUD for hospital/admin
router.post('/', protect, uploadCampImages.array('images', 5), freeCampController.createCamp); // create (with images)
router.get('/', freeCampController.getAllCamps); // list all
router.get('/specialization/:specializationId', freeCampController.getCampsBySpecialization); // get by specialization
router.get('/:id', freeCampController.getCampById); // get one
router.get('/:id/registrations', protect, freeCampController.getCampRegistrations); // get registered patients
router.put('/:id', protect, uploadCampImages.array('images', 5), freeCampController.updateCamp); // update (with images)
router.delete('/:id', protect, freeCampController.deleteCamp); // delete

// App user register for camp
router.post('/:id/register', protectAppUser, freeCampController.registerForCamp);

// App User APIs
router.get('/app-user/all', protectAppUser, freeCampController.getAllActiveCampsForAppUser);

router.get('/app-user/registered', protectAppUser, freeCampController.getRegisteredCampsForAppUser);

router.get('/app-user/:id', protectAppUser, freeCampController.getSingleCampForAppUser);

router.delete('/:id/unregister', protectAppUser, freeCampController.unregisterFromCamp);


module.exports = router;
