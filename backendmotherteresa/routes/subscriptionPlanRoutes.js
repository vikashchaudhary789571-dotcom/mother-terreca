const express = require('express');
const router = express.Router();
const { 
    getAllPlans, 
    getPlanById, 
    createPlan, 
    updatePlan, 
    deletePlan,
    purchasePlan,
    getUserSubscriptions,
    getAllSubscriptions,
    getSubscriptionStats
} = require('../controllers/subscriptionPlanController');

// Import proper middleware
const { protectAdmin } = require('../middlewares/adminAuth');
const { protectAppUser } = require('../middlewares/appUserAuth');

// ============ ADMIN ROUTES (must be before /:id) ============
// Admin routes - full subscription management
router.get('/all-subscriptions', protectAdmin, getAllSubscriptions); // Admin can view all subscriptions
router.get('/stats', protectAdmin, getSubscriptionStats); // Admin can view statistics

// ============ APP USER ROUTES (must be before /:id) ============
router.get('/my-subscriptions', protectAppUser, getUserSubscriptions); // App users can view their subscriptions

// ============ PUBLIC ROUTES ============
router.route('/')
    .get(getAllPlans)
    .post(protectAdmin, createPlan); // Only admin can create

// App User routes - subscription purchase
router.post('/:planId/purchase', protectAppUser, purchasePlan); // App users can purchase plans

// ============ PARAMETERIZED ROUTES (must be LAST) ============
router.route('/:id')
    .get(getPlanById)
    .put(protectAdmin, updatePlan) // Only admin can update
    .delete(protectAdmin, deletePlan); // Only admin can delete

module.exports = router;