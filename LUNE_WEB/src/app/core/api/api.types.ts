import type { components } from './schema';

type Schemas = components['schemas'];

export type AuthResponse = Schemas['AuthResponse'];
export type LoginRequest = Schemas['LoginRequest'];
export type ChangePasswordRequest = Schemas['ChangePasswordRequest'];
export type UserResponse = Schemas['UserResponse'];
export type StaffResponse = Schemas['StaffResponse'];
export type CreateHostRequest = Schemas['CreateHostRequest'];

export type SettingsResponse = Schemas['SettingsResponse'];
export type UpdateSettingsRequest = Schemas['UpdateSettingsRequest'];

export type CategoryResponse = Schemas['CategoryResponse'];
export type CategoryRequest = Schemas['CategoryRequest'];
export type AllergenResponse = Schemas['AllergenResponse'];
export type ProductResponse = Schemas['ProductResponse'];
export type ProductRequest = Schemas['ProductRequest'];

export type ReviewResponse = Schemas['ReviewResponse'];
export type ReviewSummaryResponse = Schemas['ReviewSummaryResponse'];
export type ReviewPage = Schemas['PagedResponseOfReviewResponse'];
export type CreateReviewRequest = Schemas['CreateReviewRequest'];

export type AvailabilitySlot = Schemas['AvailabilitySlot'];
export type TableAvailability = Schemas['TableAvailability'];
export type TableAvailabilityStatus = Schemas['TableAvailabilityStatus'];
export type CreateBookingRequest = Schemas['CreateBookingRequest'];
export type UpdateBookingRequest = Schemas['UpdateBookingRequest'];
export type BookingCreatedResponse = Schemas['BookingCreatedResponse'];
export type BookingResponse = Schemas['BookingResponse'];
export type Occasion = Schemas['Occasion'];
export type BookingStatus = Schemas['BookingStatus'];
export type BookingSource = Schemas['BookingSource'];
export type CreateWalkInRequest = Schemas['CreateWalkInRequest'];

export type TableResponse = Schemas['TableResponse'];
export type TableRequest = Schemas['TableRequest'];
