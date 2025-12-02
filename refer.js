import { ref, get, update, query, orderByChild, equalTo } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js';

// রেফারেল কনফিগারেশন
export const INITIAL_REFERRAL_BONUS = 50; // Sign-up বোনাস: দুজনেই পাবে 50 RP
export const MINING_REFERRAL_BONUS = 5; // Mining বোনাস: প্রতি 100 RP মাইনিংয়ে 5 RP
export const MINING_THRESHOLD = 100; // কত RP মাইনিং করলে বোনাস দিবে

const BASE_URL = window.location.origin;

/**
 * ইউনিক রেফারেল কোড তৈরি করা
 */
export async function generateReferralCode(currentUser) {
    if (!currentUser) {
        console.error('No current user for generating referral code');
        return null;
    }
    
    try {
        // ইউজারের UID এর শেষ 6 ক্যারেক্টার + র‍্যান্ডম 2 ক্যারেক্টার
        const uidPart = currentUser.uid.substring(currentUser.uid.length - 6).toUpperCase();
        const randomPart = Math.random().toString(36).substring(2, 4).toUpperCase();
        const referralCode = uidPart + randomPart;
        
        console.log('Generated referral code:', referralCode);
        
        // ডাটাবেসে সেভ করা
        const userRef = ref(window.firebaseDB, `users/${currentUser.uid}`);
        await update(userRef, {
            referralCode: referralCode
        });
        
        console.log('Referral code saved to database');
        
        return referralCode;
    } catch (error) {
        console.error('Error generating referral code:', error);
        
        // Error হলেও একটা টেম্পোরারি কোড রিটার্ন করা
        const fallbackCode = 'REF' + Math.random().toString(36).substring(2, 8).toUpperCase();
        console.log('Using fallback code:', fallbackCode);
        return fallbackCode;
    }
}

/**
 * রেফারেল কোড দিয়ে রেফারার খুঁজে বের করা
 */
export async function findReferrerByCode(referralCode) {
    if (!referralCode) return null;
    
    try {
        console.log('🔍 Looking for referrer with code:', referralCode);
        
        const usersRef = ref(window.firebaseDB, 'users');
        const referralQuery = query(usersRef, orderByChild('referralCode'), equalTo(referralCode));
        const snapshot = await get(referralQuery);
        
        if (snapshot.exists()) {
            // প্রথম ম্যাচ পাওয়া user রিটার্ন করা
            const users = snapshot.val();
            const referrerId = Object.keys(users)[0];
            console.log('✅ Found referrer:', referrerId);
            return referrerId;
        } else {
            console.log('❌ No referrer found with code:', referralCode);
            return null;
        }
    } catch (error) {
        console.error('Error finding referrer:', error);
        return null;
    }
}

/**
 * নতুন ইউজার সাইনআপ করার সময় রেফারেল প্রসেস করা
 */
export async function processSignupReferral(newUserId, referralCode) {
    if (!referralCode) {
        console.log('No referral code provided');
        return;
    }
    
    try {
        // রেফারার খুঁজে বের করা
        const referrerId = await findReferrerByCode(referralCode);
        
        if (!referrerId) {
            console.log('Invalid referral code');
            return;
        }
        
        // নিজেকে রেফার করা যাবে না
        if (referrerId === newUserId) {
            console.log('Cannot refer yourself');
            return;
        }
        
        console.log('🎁 Processing referral bonus...');
        
        // Referrer এর ডেটা আপডেট করা
        const referrerRef = ref(window.firebaseDB, `users/${referrerId}`);
        const referrerSnapshot = await get(referrerRef);
        
        if (referrerSnapshot.exists()) {
            const referrerData = referrerSnapshot.val();
            const currentBalance = referrerData.balance || 0;
            const referralEarnings = referrerData.referralEarnings || 0;
            const totalEarned = referrerData.totalEarned || 0;
            
            // Referrer কে বোনাস দেওয়া
            await update(referrerRef, {
                balance: currentBalance + INITIAL_REFERRAL_BONUS,
                referralEarnings: referralEarnings + INITIAL_REFERRAL_BONUS,
                totalEarned: totalEarned + INITIAL_REFERRAL_BONUS,
                [`referrals/${newUserId}`]: {
                    timestamp: Date.now(),
                    bonus: INITIAL_REFERRAL_BONUS
                }
            });
            
            console.log(`✅ Referrer (${referrerId}) received ${INITIAL_REFERRAL_BONUS} RP`);
        }
        
        // নতুন ইউজারকে বোনাস দেওয়া
        const newUserRef = ref(window.firebaseDB, `users/${newUserId}`);
        const newUserSnapshot = await get(newUserRef);
        
        if (newUserSnapshot.exists()) {
            const newUserData = newUserSnapshot.val();
            const currentBalance = newUserData.balance || 0;
            const totalEarned = newUserData.totalEarned || 0;
            
            await update(newUserRef, {
                balance: currentBalance + INITIAL_REFERRAL_BONUS,
                totalEarned: totalEarned + INITIAL_REFERRAL_BONUS,
                referredBy: referrerId,
                referralBonus: INITIAL_REFERRAL_BONUS
            });
            
            console.log(`✅ New user (${newUserId}) received ${INITIAL_REFERRAL_BONUS} RP`);
        }
        
        console.log('🎉 Referral bonus processed successfully!');
        
    } catch (error) {
        console.error('Error processing referral:', error);
    }
}

/**
 * Mining এর সময় referrer কে বোনাস দেওয়া
 * প্রতি 100 RP মাইনিং করলে referrer 5 RP পাবে
 */
export async function processMiningReferralBonus(userId, minedAmount) {
    try {
        // ইউজারের ডেটা চেক করা
        const userRef = ref(window.firebaseDB, `users/${userId}`);
        const userSnapshot = await get(userRef);
        
        if (!userSnapshot.exists()) return;
        
        const userData = userSnapshot.val();
        const referrerId = userData.referredBy;
        
        // যদি কোনো referrer না থাকে
        if (!referrerId) {
            console.log('User has no referrer');
            return;
        }
        
        // ইউজার এখন পর্যন্ত কত মাইনিং করেছে
        const totalMined = userData.totalEarned || 0;
        const previousTotal = totalMined - minedAmount;
        
        // আগের এবং নতুন মাইনিং থ্রেশহোল্ড কাউন্ট
        const previousThresholds = Math.floor(previousTotal / MINING_THRESHOLD);
        const currentThresholds = Math.floor(totalMined / MINING_THRESHOLD);
        
        // নতুন threshold পার করেছে কিনা
        if (currentThresholds > previousThresholds) {
            const bonusCount = currentThresholds - previousThresholds;
            const totalBonus = bonusCount * MINING_REFERRAL_BONUS;
            
            console.log(`🎁 Mining bonus triggered! ${bonusCount} x ${MINING_REFERRAL_BONUS} RP = ${totalBonus} RP`);
            
            // Referrer কে বোনাস দেওয়া
            const referrerRef = ref(window.firebaseDB, `users/${referrerId}`);
            const referrerSnapshot = await get(referrerRef);
            
            if (referrerSnapshot.exists()) {
                const referrerData = referrerSnapshot.val();
                const currentBalance = referrerData.balance || 0;
                const referralMiningEarnings = referrerData.referralMiningEarnings || 0;
                const totalEarned = referrerData.totalEarned || 0;
                
                await update(referrerRef, {
                    balance: currentBalance + totalBonus,
                    referralMiningEarnings: referralMiningEarnings + totalBonus,
                    totalEarned: totalEarned + totalBonus
                });
                
                console.log(`✅ Referrer received ${totalBonus} RP mining bonus!`);
                
                // Referrer কে notification পাঠানো (optional)
                await sendMiningBonusNotification(referrerId, userId, totalBonus);
            }
        }
        
    } catch (error) {
        console.error('Error processing mining referral bonus:', error);
    }
}

/**
 * Mining bonus notification পাঠানো
 */
async function sendMiningBonusNotification(referrerId, minerId, bonusAmount) {
    try {
        const notificationRef = ref(window.firebaseDB, `notifications/${referrerId}/${Date.now()}`);
        await update(notificationRef, {
            type: 'mining_bonus',
            message: `You earned ${bonusAmount} RP from your referral's mining!`,
            minerId: minerId,
            amount: bonusAmount,
            timestamp: Date.now(),
            read: false
        });
        
        console.log('📬 Mining bonus notification sent');
    } catch (error) {
        console.error('Error sending notification:', error);
    }
}

/**
 * রেফারেল লিংক কপি করা
 */
export function copyReferralLink(referralLinkDisplay, copyLinkBtn) {
    if (!referralLinkDisplay) return;
    
    const link = referralLinkDisplay.value;
    
    navigator.clipboard.writeText(link).then(() => {
        showNotification('🎉 Link copied to clipboard!', 'success');
        
        // বাটনে এনিমেশন
        if (copyLinkBtn) {
            const originalHTML = copyLinkBtn.innerHTML;
            copyLinkBtn.innerHTML = '✓ Copied!';
            copyLinkBtn.style.backgroundColor = '#10b981';
            
            setTimeout(() => {
                copyLinkBtn.innerHTML = originalHTML;
                copyLinkBtn.style.backgroundColor = '';
            }, 2000);
        }
    }).catch(err => {
        console.error('Failed to copy:', err);
        showNotification('❌ Failed to copy link', 'error');
    });
}

/**
 * রেফারেল লিংক শেয়ার করা (Web Share API)
 */
export async function shareReferralLink(referralLinkDisplay, referralCodeDisplay) {
    if (!referralLinkDisplay) return;
    
    const link = referralLinkDisplay.value;
    const code = referralCodeDisplay?.innerText || '';
    
    const shareData = {
        title: 'Join Re Network!',
        text: `🎁 Use my referral code "${code}" and get ${INITIAL_REFERRAL_BONUS} Re Points instantly! Plus earn more as you mine. Join now:`,
        url: link
    };
    
    try {
        if (navigator.share) {
            await navigator.share(shareData);
            showNotification('📤 Shared successfully!', 'success');
        } else {
            // ফলব্যাক: কপি করা
            copyReferralLink(referralLinkDisplay, null);
        }
    } catch (error) {
        // ইউজার ক্যান্সেল করলে কিছু করতে হবে না
        if (error.name !== 'AbortError') {
            console.error('Error sharing:', error);
        }
    }
}

/**
 * নোটিফিকেশন দেখানো
 */
function showNotification(msg, type = 'success') {
    let notif = document.getElementById('notification');
    
    if (!notif) {
        notif = document.createElement('div');
        notif.id = 'notification';
        notif.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%) translateY(-100px);
            background-color: ${type === 'success' ? '#10b981' : '#ef4444'};
            color: white;
            padding: 16px 24px;
            border-radius: 12px;
            font-weight: 500;
            font-size: 14px;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
            z-index: 9999;
            transition: all 0.3s ease;
            opacity: 0;
        `;
        document.body.appendChild(notif);
    }
    
    notif.innerText = msg;
    notif.style.backgroundColor = type === 'success' ? '#10b981' : '#ef4444';
    notif.style.opacity = '0';
    notif.style.transform = 'translateX(-50%) translateY(-100px)';
    
    setTimeout(() => {
        notif.style.opacity = '1';
        notif.style.transform = 'translateX(-50%) translateY(0)';
    }, 10);
    
    setTimeout(() => {
        notif.style.opacity = '0';
        notif.style.transform = 'translateX(-50%) translateY(-100px)';
    }, 3000);
}

/**
 * ইউজারের রেফারেল স্ট্যাটাস চেক করা
 */
export async function getReferralStats(userId) {
    try {
        const userRef = ref(window.firebaseDB, `users/${userId}`);
        const snapshot = await get(userRef);
        
        if (!snapshot.exists()) return null;
        
        const userData = snapshot.val();
        const referrals = userData.referrals || {};
        const referralCount = Object.keys(referrals).length;
        const signupBonus = referralCount * INITIAL_REFERRAL_BONUS;
        const miningBonus = userData.referralMiningEarnings || 0;
        const totalReferralEarnings = signupBonus + miningBonus;
        
        return {
            referralCount,
            signupBonus,
            miningBonus,
            totalReferralEarnings,
            referralCode: userData.referralCode
        };
    } catch (error) {
        console.error('Error getting referral stats:', error);
        return null;
    }
}