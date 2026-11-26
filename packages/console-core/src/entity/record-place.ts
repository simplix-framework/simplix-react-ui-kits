/** A place on the map: its latitude and its longitude, in degrees. */
export interface RecordPlace {
  readonly latitude: number;
  readonly longitude: number;
}

/**
 * Whether coordinates name a place. Zero and zero is how a record without a place stores its
 * coordinates, so it is none.
 *
 * @param place the coordinates, or nothing
 */
export function isPlace(place: RecordPlace | null | undefined): place is RecordPlace {
  return place != null && Number.isFinite(place.latitude) && Number.isFinite(place.longitude) && !(place.latitude === 0 && place.longitude === 0);
}
