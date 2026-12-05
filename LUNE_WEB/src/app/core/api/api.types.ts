import type { components } from './schema';

type Schemas = components['schemas'];

export type AuthResponse = Schemas['AuthResponse'];
export type LoginRequest = Schemas['LoginRequest'];
export type ChangePasswordRequest = Schemas['ChangePasswordRequest'];
export type UserResponse = Schemas['UserResponse'];

export type SettingsResponse = Schemas['SettingsResponse'];

export type CategoryResponse = Schemas['CategoryResponse'];
export type AllergenResponse = Schemas['AllergenResponse'];
export type ProductResponse = Schemas['ProductResponse'];

export type ReviewResponse = Schemas['ReviewResponse'];
export type ReviewSummaryResponse = Schemas['ReviewSummaryResponse'];
export type ReviewPage = Schemas['PagedResponseOfReviewResponse'];

export type AvailabilitySlot = Schemas['AvailabilitySlot'];
export type TableAvailability = Schemas['TableAvailability'];
export type TableAvailabilityStatus = Schemas['TableAvailabilityStatus'];
export type CreateBookingRequest = Schemas['CreateBookingRequest'];
export type BookingCreatedResponse = Schemas['BookingCreatedResponse'];
export type BookingResponse = Schemas['BookingResponse'];
export type Occasion = Schemas['Occasion'];
export type BookingStatus = Schemas['BookingStatus'];
