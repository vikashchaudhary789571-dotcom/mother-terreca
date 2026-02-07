# Service Discounts API Documentation

## Overview

Service Discounts is a dynamic feature that allows Hospital/Clinic/Medical users to add unlimited service discount entries. Each service discount includes:

- **Service Name**: Name of the service (e.g., OPD, IPD, Medicine, X-ray, Blood Test, etc.)
- **Discount Percentage**: Percentage discount offered (0-100%)
- **Description**: Optional description of the service
- **Is Active**: Whether the discount is currently active

## Database Schema

```javascript
serviceDiscounts: [{
    serviceName: { type: String, required: true, trim: true },
    discountPercentage: { type: Number, required: true, min: 0, max: 100 },
    description: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
}]
```

---

## API Endpoints

### 1. During Signup

**Endpoint:** `POST /api/auth/signup`

You can add service discounts during signup by including them in the request body:

**JSON Format:**
```json
{
    "name": "City Hospital",
    "email": "city@hospital.com",
    "password": "password123",
    "role": "hospital",
    "serviceDiscounts": [
        { "serviceName": "OPD", "discountPercentage": 50, "description": "Outpatient consultation" },
        { "serviceName": "IPD", "discountPercentage": 20, "description": "Inpatient services" },
        { "serviceName": "Medicine", "discountPercentage": 20 },
        { "serviceName": "Delivery", "discountPercentage": 20 },
        { "serviceName": "X-ray", "discountPercentage": 20 },
        { "serviceName": "Blood Test", "discountPercentage": 20 }
    ]
}
```

**Form-Data Format (for file uploads):**
```
serviceDiscounts: "[{\"serviceName\":\"OPD\",\"discountPercentage\":50},{\"serviceName\":\"IPD\",\"discountPercentage\":20}]"
```

Or individual fields:
```
serviceDiscounts[0][serviceName]: OPD
serviceDiscounts[0][discountPercentage]: 50
serviceDiscounts[1][serviceName]: IPD
serviceDiscounts[1][discountPercentage]: 20
```

---

### 2. Get All Service Discounts

**Endpoint:** `GET /api/auth/service-discounts`  
**Access:** Private (Requires Authentication)

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
    "success": true,
    "count": 6,
    "data": [
        {
            "_id": "64a1b2c3d4e5f6g7h8i9j0k1",
            "serviceName": "OPD",
            "discountPercentage": 50,
            "description": "Outpatient consultation",
            "isActive": true,
            "createdAt": "2024-01-15T10:30:00.000Z"
        },
        {
            "_id": "64a1b2c3d4e5f6g7h8i9j0k2",
            "serviceName": "IPD",
            "discountPercentage": 20,
            "description": "",
            "isActive": true,
            "createdAt": "2024-01-15T10:30:00.000Z"
        }
    ]
}
```

---

### 3. Add Single Service Discount

**Endpoint:** `POST /api/auth/service-discounts`  
**Access:** Private (Requires Authentication)

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
    "serviceName": "MRI Scan",
    "discountPercentage": 25,
    "description": "Magnetic Resonance Imaging",
    "isActive": true
}
```

**Response:**
```json
{
    "success": true,
    "message": "Service discount added successfully",
    "data": [/* all service discounts */]
}
```

---

### 4. Add Multiple Service Discounts (Bulk)

**Endpoint:** `POST /api/auth/service-discounts/bulk`  
**Access:** Private (Requires Authentication)

**Request Body:**
```json
{
    "serviceDiscounts": [
        { "serviceName": "CT Scan", "discountPercentage": 15 },
        { "serviceName": "Ultrasound", "discountPercentage": 20 },
        { "serviceName": "ECG", "discountPercentage": 30 },
        { "serviceName": "Lab Tests", "discountPercentage": 25 }
    ]
}
```

**Response:**
```json
{
    "success": true,
    "message": "4 service discount(s) added successfully",
    "data": [/* all service discounts */],
    "errors": null
}
```

---

### 5. Update Single Service Discount

**Endpoint:** `PUT /api/auth/service-discounts/:discountId`  
**Access:** Private (Requires Authentication)

**Request Body (partial update supported):**
```json
{
    "serviceName": "OPD Consultation",
    "discountPercentage": 55,
    "isActive": false
}
```

**Response:**
```json
{
    "success": true,
    "message": "Service discount updated successfully",
    "data": [/* all service discounts */]
}
```

---

### 6. Remove Single Service Discount

**Endpoint:** `DELETE /api/auth/service-discounts/:discountId`  
**Access:** Private (Requires Authentication)

**Response:**
```json
{
    "success": true,
    "message": "Service discount removed successfully",
    "data": [/* remaining service discounts */]
}
```

---

### 7. Replace All Service Discounts

**Endpoint:** `PUT /api/auth/service-discounts`  
**Access:** Private (Requires Authentication)

This replaces ALL existing service discounts with the new array.

**Request Body:**
```json
{
    "serviceDiscounts": [
        { "serviceName": "OPD", "discountPercentage": 60 },
        { "serviceName": "IPD", "discountPercentage": 25 }
    ]
}
```

**Response:**
```json
{
    "success": true,
    "message": "Service discounts updated successfully",
    "count": 2,
    "data": [/* new service discounts */]
}
```

---

### 8. Update via Update Profile

**Endpoint:** `PUT /api/auth/update-profile`  
**Access:** Private (Requires Authentication)

You can also update service discounts as part of profile update:

**Request Body:**
```json
{
    "name": "Updated Hospital Name",
    "serviceDiscounts": [
        { "serviceName": "OPD", "discountPercentage": 50 },
        { "serviceName": "Surgery", "discountPercentage": 10 }
    ]
}
```

---

## Sample Common Service Types

| Service Name | Description |
|-------------|-------------|
| OPD | Outpatient Department |
| IPD | Inpatient Department |
| Medicine | Pharmacy/Medications |
| Delivery | Childbirth Services |
| X-ray | X-ray Imaging |
| Blood Test | Blood/Lab Tests |
| CT Scan | CT Imaging |
| MRI | MRI Imaging |
| Ultrasound | USG Services |
| ECG | Electrocardiogram |
| Surgery | Surgical Procedures |
| Dialysis | Kidney Dialysis |
| Physiotherapy | Physical Therapy |
| Emergency | Emergency Services |
| ICU | Intensive Care Unit |
| Dental | Dental Services |
| Eye Care | Ophthalmology |

---

## Error Handling

| Status Code | Message |
|------------|---------|
| 400 | Service name is required |
| 400 | Discount percentage is required |
| 400 | Discount percentage must be between 0 and 100 |
| 400 | Please provide an array of service discounts |
| 404 | User not found |
| 404 | Service discount not found |
| 500 | Error fetching/adding/updating/removing service discounts |

---

## Notes

1. **Dynamic**: Users can add unlimited service discounts
2. **Validation**: Discount percentage must be 0-100
3. **Soft Delete**: Use `isActive: false` instead of deleting for audit purposes
4. **Default Active**: New discounts are active by default (`isActive: true`)
5. **Timestamps**: Each discount has `createdAt` timestamp
