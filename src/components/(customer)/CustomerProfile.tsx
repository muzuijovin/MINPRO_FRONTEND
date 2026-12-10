'use client';

import { useEffect, useState, type ChangeEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useAuthStore } from '@/store/useAuthStore';
import { useSession } from '@/features/auth/hooks/useSession';
import { axiosInstance } from '@/lib/axios-instance.lib';

type CustomerProfileData = {
  fullname: string;
  phoneNumber: string;
  dateOfBirth: string | null;
  avatarUrl: string | null;
};

type ProfileApiResponse = {
  success: boolean;
  message: string;
  data: CustomerProfileData;
};

export default function CustomerProfile() {
  const queryClient = useQueryClient();

  const [isConfirmSaveOpen, setIsConfirmSaveOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const { username, email, role, isChecked } = useAuthStore();

  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const { data: sessionUser } = useSession();
  const referralCode = sessionUser?.referralCode ?? '';

  // GET CUSTOMER PROFILE
  const { data: customerProfile } = useQuery({
    queryKey: ['customer', 'profile'],
    enabled: isChecked && role === 'CUSTOMER',
    queryFn: async (): Promise<CustomerProfileData | null> => {
      try {
        const response = await axiosInstance.get<ProfileApiResponse>(
          '/api/v1/profiles/customer',
        );

        return response.data.data;
      } catch (error) {
        // Customer baru mungkin belum mempunyai profil.
        if (axios.isAxiosError(error) && error.response?.status === 404) {
          return null;
        }

        throw error;
      }
    },
    retry: false,
  });

  // ISI FORM DARI DATABASE
  useEffect(() => {
    if (!customerProfile) return;

    setFullName(customerProfile.fullname ?? '');
    setPhoneNumber(customerProfile.phoneNumber ?? '');

    setDateOfBirth(
      customerProfile.dateOfBirth
        ? customerProfile.dateOfBirth.slice(0, 10)
        : '',
    );
  }, [customerProfile]);

  // BERSIHKAN URL PREVIEW
  useEffect(() => {
    return () => {
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  // CHANGE PHOTO
  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      toast.error('Foto harus berformat JPG atau PNG.');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ukuran foto maksimal 5 MB.');
      event.target.value = '';
      return;
    }

    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));

    event.target.value = '';
  };

  // SAVE PERSONAL DETAILS + UPLOAD AVATAR
  const handleConfirmSave = async () => {
    if (isSaving) return;

    const fullname = fullName.trim();
    const phone = phoneNumber.trim();

    if (!fullname || !phone) {
      toast.error('Full Name dan Phone Number wajib diisi.');
      return;
    }

    setIsSaving(true);

    try {
      // Simpan Personal Details
      await axiosInstance.put('/api/v1/profiles/customer', {
        fullname,
        phoneNumber: phone,
        dateOfBirth: dateOfBirth || undefined,
      });

      // Upload foto baru jika dipilih
      if (photoFile) {
        const formData = new FormData();
        formData.append('avatar', photoFile);

        try {
          await axiosInstance.patch(
            '/api/v1/profiles/customer/avatar',
            formData,
          );

          // Perbarui cache avatar setelah upload berhasil
          await queryClient.invalidateQueries({
            queryKey: ['customer', 'profile', 'avatar'],
          });

          setPhotoFile(null);
          setPhotoPreview(null);
        } catch (uploadError) {
          console.error('Failed to upload customer avatar:', uploadError);

          toast.warning(
            'Personal Details tersimpan, tetapi upload foto gagal. Silakan coba Save Changes lagi.',
          );

          setIsConfirmSaveOpen(false);
          return;
        }
      }

      setIsConfirmSaveOpen(false);
      toast.success('Profile updated successfully.');
    } catch (error) {
      console.error('Failed to save customer profile:', error);

      toast.error('Failed to save profile. Please try again.');
    } finally {
      // Perbarui data profil dari backend
      await queryClient.invalidateQueries({
        queryKey: ['customer', 'profile'],
      });

      setIsSaving(false);
    }
  };

  // COPY REFERRAL CODE
  const handleCopyReferralCode = async () => {
    if (!referralCode) {
      toast.info('Referral code belum tersedia');
      return;
    }

    try {
      await navigator.clipboard.writeText(referralCode);

      toast.success('Referral code copied to clipboard.');
    } catch {
      toast.error('Failed to copy referral code.');
    }
  };

  return (
    <>
      {/* MAIN */}
      <main className="flex flex-col items-start w-full h-fit pb-3.5 bg-[#F8F9FF]">
        {/* CONTAINER */}
        <div className="flex flex-col items-center w-full h-fit gap-y-6 px-4 sm:px-6 lg:px-8 pt-0 pb-6">
          {/* FORM - EDIT PROFILE */}
          <div className="relative flex flex-col items-start w-full max-w-4xl min-w-0 h-fit gap-y-6 px-4 sm:px-6 py-6 rounded-xl bg-white">
            {/* FORM SHADOW */}
            <div className="absolute inset-0 rounded-xl bg-white/[0.002] shadow-[0px_4px_16px_-2px_#061B3A0A,0px_1px_3px_0px_#061B3A05] pointer-events-none" />

            {/* HEADING */}
            <div className="flex flex-col items-start w-full h-fit gap-y-1 pb-4 border-b-2 border-[#EFF4FF]">
              <h2 className="flex flex-col items-start w-full h-fit">
                <span className="w-full h-fit font-sans font-semibold text-xl leading-7 tracking-[-0.5px] text-[#061B3A]">
                  Edit Profile
                </span>
              </h2>

              <div className="flex flex-col items-start w-full h-fit">
                <p className="w-full h-fit font-sans font-normal text-sm leading-5 tracking-normal text-[#4D5E81]">
                  Edit your personal information and profile picture.
                </p>
              </div>
            </div>

            {/* PROFILE PHOTO */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-start w-full h-fit gap-4 sm:gap-6 pb-4 border-2 border-[#EFF4FF]">
              <div className="flex flex-col items-start w-fit h-fit">
                <div className="flex flex-col items-start justify-start w-24 h-24 px-1 py-1 rounded-full bg-[#C6D7FF] shadow-[0px_0px_0px_4px_#EFF4FF,0px_4px_6px_-1px_#0000001A,0px_2px_4px_-2px_#0000001A]">
                  <div className="flex flex-row items-center justify-center w-full h-full rounded-full overflow-hidden bg-[#EFF4FF]">
                    {(photoPreview || customerProfile?.avatarUrl) && (
                      <img
                        src={photoPreview || customerProfile?.avatarUrl || ''}
                        alt="Customer Profile Photo"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* CHANGE PHOTO */}
              <div className="flex flex-col items-start w-fit h-fit gap-y-1">
                <div className="flex flex-row items-center justify-start w-fit h-fit">
                  <label
                    htmlFor="profilePhoto"
                    className="flex flex-row items-center justify-start w-fit h-fit gap-x-1 px-4 py-1 rounded-md bg-[#E6EEFF] cursor-pointer"
                  >
                    <div className="flex flex-col items-start w-fit h-fit">
                      <img
                        src="/upload.svg"
                        alt="Upload Photo"
                        className="w-2 h-5 scale-[1.5] -translate-x-1 shrink-0"
                      />
                    </div>

                    <div className="flex flex-col items-start w-fit h-fit">
                      <span className="font-sans font-bold text-sm leading-4 tracking-[0.24px] text-[#061B3A]">
                        Change Photo
                      </span>
                    </div>
                  </label>
                </div>

                <input
                  type="file"
                  id="profilePhoto"
                  name="profilePhoto"
                  accept="image/jpeg,image/png"
                  onChange={handlePhotoChange}
                  className="hidden"
                />

                <p className="font-sans font-normal text-xs leading-[18px] tracking-normal text-[#4D5E81]">
                  JPG, PNG up to 5MB. 400×400px recommended.
                </p>
              </div>
            </div>

            {/* PERSONAL DETAILS */}
            <div className="flex flex-col items-start w-full h-fit gap-y-4">
              <div className="flex flex-row items-center justify-between w-full h-fit pb-1">
                <div className="flex flex-col items-start w-fit h-fit">
                  <h3 className="font-sans font-semibold text-xl text-[#061B3A] leading-7 tracking-[-0.5px]">
                    Personal Details
                  </h3>
                </div>

                <div className="flex flex-col items-start w-fit h-fit">
                  <img
                    src="/personal-details.svg"
                    alt="Personal Details"
                    className="text-[#4D5E81] w-[18.33px] h-[18.33px] shrink-0"
                  />
                </div>
              </div>

              {/* GRID PERSONAL DETAILS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 w-full h-fit gap-x-4 gap-y-4">
                {/* FULL NAME */}
                <div className="flex flex-col items-start min-w-0 w-full h-fit gap-y-1 col-span-1 row-span-1">
                  <label
                    htmlFor="fullName"
                    className="flex flex-col items-start w-full h-fit"
                  >
                    <span className="font-sans font-bold text-base text-[#10213B] leading-4 tracking-[0.24px]">
                      Full Name *
                    </span>
                  </label>

                  <input
                    type="text"
                    id="fullName"
                    name="fullName"
                    placeholder="Enter your Full Name"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    className="flex flex-row items-start justify-center w-full sm:max-w-90 h-9 rounded-lg px-4 bg-white border border-[#FF6B1A]/50 outline-none"
                  />
                </div>

                {/* PHONE NUMBER */}
                <div className="flex flex-col items-start min-w-0 w-full h-fit gap-y-1 col-span-1 row-span-1">
                  <label
                    htmlFor="phoneNumber"
                    className="flex flex-col items-start w-full h-fit"
                  >
                    <span className="font-sans font-bold text-base text-[#10213B] leading-4 tracking-[0.24px]">
                      Phone Number *
                    </span>
                  </label>

                  <div className="relative w-full h-fit">
                    <input
                      type="tel"
                      id="phoneNumber"
                      name="phoneNumber"
                      placeholder="Enter your phone number"
                      value={phoneNumber}
                      onChange={(event) => setPhoneNumber(event.target.value)}
                      className="w-full h-9 rounded-lg pl-4 pr-10 bg-white border border-[#FF6B1A]/50 outline-none"
                    />

                    <img
                      src="/phone-number.svg"
                      alt="Phone Number"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-[13.5px] h-[13.5px] shrink-0"
                    />
                  </div>
                </div>

                {/* DATE OF BIRTH */}
                <div className="col-span-1 sm:col-span-2 row-span-1 flex flex-col items-start min-w-0 w-full h-fit gap-y-1">
                  <label
                    htmlFor="dateofBirth"
                    className="flex flex-col items-start w-full h-fit"
                  >
                    <span className="font-sans font-bold text-base text-[#10213B] leading-4 tracking-[0.24px]">
                      Date of Birth
                    </span>
                  </label>

                  <input
                    type="date"
                    id="dateofBirth"
                    name="dateofBirth"
                    value={dateOfBirth}
                    onChange={(event) => setDateOfBirth(event.target.value)}
                    className="flex flex-row items-start justify-start w-full sm:max-w-90 min-w-0 h-9 rounded-lg px-4 py-1 bg-white border border-[#FF6B1A]/50 outline-none"
                  />
                </div>
              </div>

              {/* ACCOUNT INFORMATION */}
              <div className="flex flex-col items-start w-full h-fit gap-y-4 pt-4 border-2 border-[#EFF4FF]">
                <div className="flex flex-row items-center justify-start w-full h-fit pb-1">
                  <div className="flex flex-col items-start w-full h-fit">
                    <span className="w-full h-fit font-sans font-semibold text-xl text-[#061B3A] leading-7 tracking-[-0.5px]">
                      Account Information
                    </span>
                  </div>
                </div>

                {/* GRID ACCOUNT INFORMATION */}
                <div className="grid grid-cols-1 sm:grid-cols-2 w-full h-fit gap-x-4 gap-y-4">
                  {/* USERNAME */}
                  <div className="flex flex-col items-start w-full h-fit gap-y-1 col-span-2 row-span-1">
                    <label
                      htmlFor="username"
                      className="flex flex-col items-start w-full h-fit"
                    >
                      <span className="font-sans font-bold text-base text-[#10213B] leading-4 tracking-[0.24px]">
                        Username *
                      </span>
                    </label>

                    <input
                      type="text"
                      id="username"
                      name="username"
                      value={isChecked ? username : ''}
                      readOnly
                      placeholder={
                        isChecked ? 'Belum tersedia' : 'Memuat data...'
                      }
                      className="w-full h-9 rounded-lg px-4 bg-[#F1F5F9] border border-[#E2E8F0] outline-none"
                    />
                  </div>

                  {/* EMAIL ADDRESS */}
                  <div className="flex flex-col items-start w-full h-fit gap-y-1 col-span-1 row-span-1">
                    <label
                      htmlFor="email"
                      className="flex flex-col items-start w-full h-fit"
                    >
                      <span className="font-sans font-bold text-base text-[#10213B] leading-4 tracking-[0.24px]">
                        Email Address *
                      </span>
                    </label>

                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={isChecked ? email : ''}
                      readOnly
                      placeholder={
                        isChecked ? 'Belum tersedia' : 'Memuat data...'
                      }
                      className="w-full h-9 rounded-lg px-4 bg-[#F1F5F9] border border-[#E2E8F0] outline-none"
                    />
                  </div>

                  {/* ROLE */}
                  <div className="flex flex-col items-start w-full h-fit gap-y-1 col-span-1 row-span-1">
                    <div className="flex flex-col items-start w-full h-fit">
                      <span className="font-sans font-bold text-base text-[#10213B] leading-4 tracking-[0.24px]">
                        Role
                      </span>
                    </div>

                    <div className="flex flex-row items-center justify-start w-full h-10">
                      <div className="flex flex-row flex-wrap items-center justify-between w-full h-full gap-2 px-3 sm:px-4 py-2 rounded-md bg-[#F1F5F9] border border-[#E2E8F0]">
                        <div className="flex flex-row items-center justify-start w-fit h-fit gap-x-2">
                          <span className="w-2.5 h-2.5 shrink-0 rounded-full bg-[#FF6B1A]" />

                          <div className="flex flex-col items-start w-fit h-fit">
                            <span className="font-sans font-bold text-sm text-[#10213B]">
                              {isChecked ? role : ''}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col items-start w-fit h-fit">
                          <span className="font-sans font-semibold text-sm leading-4 tracking-[0.6px] text-[#94A3B8]">
                            READ-ONLY
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* REFERRAL CODE LABEL */}
                  <div className="flex flex-col items-start w-full h-fit gap-y-1 col-span-2 row-span-1">
                    <label
                      htmlFor="referralCode"
                      className="flex flex-col sm:flex-row items-start sm:items-center justify-between w-full h-fit gap-2 sm:gap-0"
                    >
                      <span className="w-fit h-fit font-sans font-bold text-base text-[#10213B] leading-4 tracking-[0.24px]">
                        Referral Code
                      </span>

                      <div className="flex flex-col items-start w-fit h-fit">
                        <span className="font-sans font-normal text-base text-[#10213B] leading-4 tracking-[0.24px]">
                          Permanent Code
                        </span>
                      </div>
                    </label>
                  </div>
                </div>

                {/* REFERRAL CODE + COPY */}
                <div className="flex flex-row items-center justify-start w-full h-fit gap-x-2">
                  <div className="relative flex-1 min-w-0 h-fit">
                    <input
                      type="text"
                      id="referralCode"
                      name="referralCode"
                      value={referralCode}
                      placeholder="Belum tersedia"
                      readOnly
                      className="w-full h-fit px-4 py-2 pr-10 rounded-md font-bold bg-[#F1F5F9] border border-[#E2E8F0] outline-none"
                    />

                    <img
                      src="/padlock.svg"
                      alt=""
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-[13.5px] h-[13.5px] shrink-0"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyReferralCode}
                    className="flex flex-row items-center justify-start w-fit h-fit gap-x-1.5 px-4 py-2 rounded-md bg-[#F1F5F9] border border-[#E2E8F0] cursor-pointer"
                  >
                    <div className="flex flex-col items-center justify-start w-fit h-fit">
                      <img
                        src="/copy.svg"
                        alt=""
                        className="w-[11.33px] h-[11.33px] shrink-0"
                      />
                    </div>

                    <div className="flex flex-col items-center justify-start w-fit h-fit">
                      <span className="font-sans font-semibold text-sm leading-4 tracking-[0.24px] text-[#334155]">
                        Copy
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {/* SAVE CHANGES */}
              <div className="flex flex-row items-start justify-end w-full h-fit pt-2 border-2 border-[#EFF4FF]">
                <button
                  type="button"
                  onClick={() => setIsConfirmSaveOpen(true)}
                  disabled={isSaving}
                  className="flex flex-row items-center justify-center w-full sm:w-fit h-fit gap-x-1 px-10 py-2 rounded-full bg-[#FF6B1A] shadow-[0px_4px_6px_-1px_#0000001A,0px_2px_4px_-2px_#0000001A] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex flex-col items-center justify-start w-fit h-fit">
                    <img
                      src="/save-changes.svg"
                      alt=""
                      className="w-[13.5px] h-[13.5px] shrink-0"
                    />
                  </div>

                  <div className="flex flex-col items-center justify-start w-fit h-fit">
                    <span className="font-sans font-semibold text-sm leading-5 tracking-[0.14px] text-white">
                      Save Changes
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* CONFIRM SAVE MODAL */}
        {isConfirmSaveOpen && (
          <div className="fixed inset-0 z-50 flex flex-row items-center justify-center px-4 py-6 bg-[#061B3A]/50 backdrop-blur-xs">
            <div className="relative flex flex-col items-center justify-start w-full max-w-md h-auto min-h-51 gap-y-0 px-4 sm:px-6 pt-10 pb-6 rounded-2xl bg-white border border-[#EFF4FF]">
              <div className="absolute inset-0 rounded-2xl shadow-[0px_20px_30px_-6px_#061B3A1F,0px_8px_12px_-4px_#061B3A0F] pointer-events-none" />

              <div className="flex flex-col items-center w-fit h-fit pb-1">
                <h3 className="flex flex-col items-center justify-start w-fit h-fit font-sans font-bold text-xl leading-7 tracking-[-0.5px] text-[#061B3A] text-center">
                  Confirm Save
                </h3>
              </div>

              <div className="flex flex-col items-start w-fit h-fit pb-6">
                <div className="flex flex-col items-center justify-start w-fit h-fit pl-3.5 pr-3.5">
                  <p className="w-fit h-fit font-sans font-normal text-sm leading-5 tracking-normal text-[#4D5E81] text-center">
                    Are you sure you want to save the changes to your profile?
                  </p>
                </div>
              </div>

              {/* CLOSE MODAL */}
              <button
                type="button"
                onClick={() => {
                  if (!isSaving) {
                    setIsConfirmSaveOpen(false);
                  }
                }}
                disabled={isSaving}
                className="absolute top-[17px] right-[17px] flex flex-row items-center justify-center w-8 h-8 rounded-full cursor-pointer disabled:opacity-50"
              >
                <div className="flex flex-col items-center justify-start w-fit h-fit">
                  <img
                    src="/close.svg"
                    alt=""
                    className="w-[11.67px] h-[11.67px] shrink-0"
                  />
                </div>
              </button>

              {/* BUTTON ACTIONS */}
              <div className="flex flex-row items-start justify-center w-full h-fit gap-x-2 pt-1">
                {/* CANCEL */}
                <button
                  type="button"
                  onClick={() => {
                    if (!isSaving) {
                      setIsConfirmSaveOpen(false);
                    }
                  }}
                  disabled={isSaving}
                  className="flex flex-col items-center justify-center flex-1 h-[38px] px-4 py-2 rounded-xl border border-[#EFF4FF] bg-white cursor-pointer disabled:opacity-50"
                >
                  <span className="w-fit h-fit font-sans font-semibold text-sm leading-5 tracking-[0.14px] text-[#061B3A]">
                    Cancel
                  </span>
                </button>

                {/* CONFIRM SAVE */}
                <button
                  type="button"
                  onClick={handleConfirmSave}
                  disabled={isSaving}
                  className="flex flex-row items-center justify-center h-[38px] gap-x-1.5 px-4 py-2.25 rounded-xl bg-[#FF6B1A] shadow-[0px_4px_6px_-1px_#0000001A,0px_2px_4px_-2px_#0000001A] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex flex-col items-center justify-start w-fit h-fit">
                    <img
                      src="/check.svg"
                      alt=""
                      className="w-[12.23px] h-[9.02px] scale-[1.5] shrink-0"
                    />
                  </div>

                  <div className="flex flex-col items-center justify-start w-fit h-fit">
                    <span className="w-fit h-fit font-sans font-semibold text-sm leading-5 tracking-[0.14px] text-white">
                      {isSaving ? 'Saving...' : 'Confirm Save'}
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
