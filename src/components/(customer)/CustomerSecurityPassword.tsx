'use client';

import { useState, type FormEvent } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { axiosInstance } from '@/lib/axios-instance.lib';

export default function SecurityPasswordPage() {
  // SHOW / HIDE PASSWORD
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // PASSWORD FORM
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // LOADING STATE
  const [isSubmitting, setIsSubmitting] = useState(false);

  // CHANGE PASSWORD
  const handleChangePassword = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (isSubmitting) return;

    // Validasi input kosong
    if (
      !currentPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      toast.error('All password fields are required.');
      return;
    }

    // Validasi konfirmasi password
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }

    // Password baru tidak boleh sama dengan password lama
    if (currentPassword === newPassword) {
      toast.error(
        'New password must be different from current password.',
      );
      return;
    }

    // Validasi password baru sesuai backend Zod
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }

    if (!/[A-Z]/.test(newPassword)) {
      toast.error('Password must contain at least 1 uppercase letter.');
      return;
    }

    if (!/[a-z]/.test(newPassword)) {
      toast.error('Password must contain at least 1 lowercase letter.');
      return;
    }

    if (!/[0-9]/.test(newPassword)) {
      toast.error('Password must contain at least 1 number.');
      return;
    }

    if (!/[^A-Za-z0-9]/.test(newPassword)) {
      toast.error('Password must contain at least 1 special character.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Kirim ketiga field sesuai changePasswordUserSchema
      await axiosInstance.patch(
        '/api/v1/auth/change-password',
        {
          oldPassword: currentPassword,
          newPassword: newPassword,
          confirmPassword: confirmPassword,
        },
      );

      toast.success('Password changed successfully.');

      // Kosongkan form setelah berhasil
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      // Sembunyikan password kembali
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message =
          error.response?.data?.message ||
          'Failed to change password. Please try again.';

        toast.error(
          typeof message === 'string'
            ? message
            : 'Failed to change password. Please try again.',
        );
      } else {
        toast.error(
          'Something went wrong. Please try again.',
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    // MAIN CONTENT
    <div className="flex flex-row items-start justify-center w-full h-fit">
      {/* CHANGE PASSWORD CARD */}
      <div className="flex flex-col items-start w-full max-w-3xl h-fit gap-y-6 p-6 rounded-xl bg-white border border-[#EFF4FF] shadow-[0px_2px_8px_0px_#061B3A08]">
        {/* CARD HEADER */}
        <div className="flex flex-col items-start w-full h-fit gap-y-1 pb-4 border-b border-[#EFF4FF]">
          <h2 className="font-sans font-bold text-xl leading-7 text-[#061B3A]">
            Change Password
          </h2>

          <p className="font-sans font-normal text-xs leading-5 text-[#52688C]">
            Keep your account secure to protect your profile and event tickets.
          </p>
        </div>

        {/* CHANGE PASSWORD FORM */}
        <form
          onSubmit={handleChangePassword}
          className="flex flex-col items-start w-full h-fit gap-y-5"
        >
          {/* CURRENT PASSWORD FIELD */}
          <div className="flex flex-col items-start w-full h-fit gap-y-2">
            <label
              htmlFor="currentPassword"
              className="font-sans font-semibold text-xs text-[#061B3A]"
            >
              Current Password
            </label>

            <div className="relative w-full">
              <input
                type={showCurrentPassword ? 'text' : 'password'}
                id="currentPassword"
                name="currentPassword"
                placeholder="Enter current password"
                value={currentPassword}
                onChange={(event) =>
                  setCurrentPassword(event.target.value)
                }
                required
                autoComplete="current-password"
                className="w-full h-12 pl-4 pr-12 rounded-lg bg-[#EFF4FF] text-sm text-[#061B3A] outline-none"
              />

              {/* SHOW / HIDE CURRENT PASSWORD */}
              <button
                type="button"
                onClick={() =>
                  setShowCurrentPassword(!showCurrentPassword)
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <img
                  src={
                    showCurrentPassword
                      ? '/eye-slash.svg'
                      : '/eye.svg'
                  }
                  alt={
                    showCurrentPassword
                      ? 'Hide current password'
                      : 'Show current password'
                  }
                  className="w-4 h-4"
                />
              </button>
            </div>
          </div>

          {/* NEW PASSWORD FIELD */}
          <div className="flex flex-col items-start w-full h-fit gap-y-2">
            <label
              htmlFor="newPassword"
              className="font-sans font-semibold text-xs text-[#061B3A]"
            >
              New Password
            </label>

            <div className="relative w-full">
              <input
                type={showNewPassword ? 'text' : 'password'}
                id="newPassword"
                name="newPassword"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(event) =>
                  setNewPassword(event.target.value)
                }
                required
                autoComplete="new-password"
                className="w-full h-12 pl-4 pr-12 rounded-lg bg-[#EFF4FF] text-sm text-[#061B3A] outline-none"
              />

              {/* SHOW / HIDE NEW PASSWORD */}
              <button
                type="button"
                onClick={() =>
                  setShowNewPassword(!showNewPassword)
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <img
                  src={
                    showNewPassword
                      ? '/eye-slash.svg'
                      : '/eye.svg'
                  }
                  alt={
                    showNewPassword
                      ? 'Hide new password'
                      : 'Show new password'
                  }
                  className="w-4 h-4"
                />
              </button>
            </div>
          </div>

          {/* CONFIRM NEW PASSWORD FIELD */}
          <div className="flex flex-col items-start w-full h-fit gap-y-2">
            <label
              htmlFor="confirmPassword"
              className="font-sans font-semibold text-xs text-[#061B3A]"
            >
              Confirm New Password
            </label>

            <div className="relative w-full">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                id="confirmPassword"
                name="confirmPassword"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(event.target.value)
                }
                required
                autoComplete="new-password"
                className="w-full h-12 pl-4 pr-12 rounded-lg bg-[#EFF4FF] text-sm text-[#061B3A] outline-none"
              />

              {/* SHOW / HIDE CONFIRM PASSWORD */}
              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <img
                  src={
                    showConfirmPassword
                      ? '/eye-slash.svg'
                      : '/eye.svg'
                  }
                  alt={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                  className="w-4 h-4"
                />
              </button>
            </div>
          </div>

          {/* CHANGE PASSWORD BUTTON */}
          <div className="flex flex-row items-center justify-end w-full h-fit pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex flex-row items-center justify-center w-fit h-10 px-6 rounded-full bg-[#FF6B1A] font-sans font-semibold text-xs text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting
                ? 'Changing Password...'
                : 'Change Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
