import { APP_CONSTANTS } from '../constants/appConstants.js';
import { dbService } from './dbService.js';

export const authService = {
  // Check existing session
  getCurrentUser: () => {
    try {
      const stored = localStorage.getItem(APP_CONSTANTS.keyUser);
      if (stored) {
        const user = JSON.parse(stored);
        if (user && user.id && user.role) return user;
      }
    } catch (e) {
      console.error('Session retrieval error', e);
    }
    return null;
  },

  login: async ({ identifier, password, role = 'owner' }) => {
    // Simulated small network delay
    await new Promise((r) => setTimeout(r, 350));

    const cleanId = (identifier || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();

    if (!cleanId || !cleanPass) {
      throw new Error('Please enter both Email/Phone and Password/PIN.');
    }

    const staffMembers = await dbService.getStaffMembers();
    const idDigits = cleanId.replace(/[^0-9]/g, '');

    // Search for staff matching email or mobile number
    const matchedStaff = staffMembers.find((s) => {
      const emailMatches = s.email && s.email.toLowerCase() === cleanId;
      const phoneDigits = s.phone ? s.phone.replace(/[^0-9]/g, '') : '';
      const phoneMatches = idDigits.length >= 7 && phoneDigits.includes(idDigits);
      return emailMatches || phoneMatches;
    });

    if (!matchedStaff) {
      throw new Error('No staff account found matching that email or mobile number.');
    }

    // Verify PIN / Password
    if (matchedStaff.pin && String(matchedStaff.pin).trim() !== cleanPass) {
      throw new Error('Invalid PIN / password. Please check your credentials.');
    }

    const user = {
      id: matchedStaff.id,
      name: matchedStaff.name,
      email: matchedStaff.email || `${matchedStaff.role}@eggledger.com`,
      phone: matchedStaff.phone || '',
      role: matchedStaff.role || role,
      businessId: 'biz_01',
      token: `jwt_session_${matchedStaff.id}_${Date.now()}`,
      lastLogin: new Date().toISOString(),
    };

    localStorage.setItem(APP_CONSTANTS.keyUser, JSON.stringify(user));
    localStorage.setItem(APP_CONSTANTS.keyAuthToken, user.token);

    return user;
  },

  signup: async ({ name, businessName, phone, email, password }) => {
    await new Promise((r) => setTimeout(r, 400));

    const cleanName = (name || '').trim();
    const cleanBusiness = (businessName || '').trim();
    const cleanPass = (password || '').trim() || '1111';

    if (!cleanName) {
      throw new Error('Full name is required.');
    }
    if (!cleanBusiness) {
      throw new Error('Wholesale business name is required.');
    }

    const staffId = `stf_${Date.now()}`;
    const newUser = {
      id: staffId,
      name: cleanName,
      email: (email || '').trim().toLowerCase() || `owner_${Date.now()}@eggledger.com`,
      phone: (phone || '').trim(),
      role: 'owner',
      businessId: 'biz_01',
      token: `jwt_session_${Date.now()}`,
      lastLogin: new Date().toISOString(),
    };

    if (cleanBusiness) {
      await dbService.updateBusinessProfile({ name: cleanBusiness });
    }

    // Save newly created owner as a staff member so they can log back in
    await dbService.saveStaffMember({
      id: staffId,
      name: newUser.name,
      email: newUser.email,
      phone: newUser.phone,
      role: 'owner',
      pin: cleanPass,
      canEditPastBills: true,
      canDeleteBills: true,
      isActive: true,
    });

    localStorage.setItem(APP_CONSTANTS.keyUser, JSON.stringify(newUser));
    localStorage.setItem(APP_CONSTANTS.keyAuthToken, newUser.token);

    return newUser;
  },

  forgotPassword: async (identifier) => {
    await new Promise((r) => setTimeout(r, 400));
    const cleanId = (identifier || '').trim().toLowerCase();
    const idDigits = cleanId.replace(/[^0-9]/g, '');

    if (!cleanId) {
      throw new Error('Please enter your registered email or phone number.');
    }

    const staffMembers = await dbService.getStaffMembers();
    const matchedStaff = staffMembers.find((s) => {
      const emailMatches = s.email && s.email.toLowerCase() === cleanId;
      const phoneDigits = s.phone ? s.phone.replace(/[^0-9]/g, '') : '';
      const phoneMatches = idDigits.length >= 7 && phoneDigits.includes(idDigits);
      return emailMatches || phoneMatches;
    });

    if (!matchedStaff) {
      throw new Error('No registered account found with that email or phone number.');
    }

    return {
      success: true,
      message: `Verification code / PIN reminder sent. Your login PIN is: ${matchedStaff.pin}`,
    };
  },

  logout: () => {
    localStorage.removeItem(APP_CONSTANTS.keyUser);
    localStorage.removeItem(APP_CONSTANTS.keyAuthToken);
  },

  // Switch role with staff member matching
  switchRole: async (newRole) => {
    const staffMembers = await dbService.getStaffMembers();
    const staff = staffMembers.find((s) => s.role === newRole) || staffMembers[0];
    const user = {
      id: staff.id,
      name: staff.name,
      email: staff.email || `${newRole}@eggledger.com`,
      phone: staff.phone || '',
      role: staff.role,
      businessId: 'biz_01',
      token: `jwt_session_${staff.id}_${Date.now()}`,
      lastLogin: new Date().toISOString(),
    };
    localStorage.setItem(APP_CONSTANTS.keyUser, JSON.stringify(user));
    return user;
  },
};
