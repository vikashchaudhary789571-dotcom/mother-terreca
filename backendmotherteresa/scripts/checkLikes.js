const mongoose = require('mongoose');
const Video = require('../models/Video');
const VideoLike = require('../models/VideoLike');
const AppUser = require('../models/AppUser');

async function checkLikes() {
  try {
    await mongoose.connect('mongodb://localhost:27017/mother_teresa_db');
    console.log('✅ Connected to MongoDB');

    // Find video with likes
    const video = await Video.findOne().sort({ likes_count: -1 });
    console.log('\n📹 Video:', video.title);
    console.log('   Likes count in video:', video.likes_count);

    // Find actual likes
    const likes = await VideoLike.find({ video_id: video._id }).populate('user_id');
    console.log('\n❤️ Actual likes in VideoLike collection:', likes.length);

    if (likes.length > 0) {
      console.log('\n👥 Users who liked:');
      for (const like of likes) {
        if (like.user_id) {
          console.log(`   - ${like.user_id.name} (${like.user_id.email})`);
          console.log(`     Liked at: ${like.createdAt}`);
        } else {
          console.log(`   - USER DELETED (like ID: ${like._id})`);
        }
      }
    }

    // Check AppUser collection
    const appUserCount = await AppUser.countDocuments();
    console.log(`\n👤 Total AppUsers in database: ${appUserCount}`);

    await mongoose.connection.close();
    console.log('\n✅ Done');
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkLikes();
