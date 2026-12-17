const DEVICE_ID_KEY = 'hatch-a-pet.device-id.v1'
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export class DeviceIdentityError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DeviceIdentityError'
  }
}

export function getOrCreateDeviceId(storage: Storage = window.localStorage): string {
  try {
    const stored = storage.getItem(DEVICE_ID_KEY)
    if (stored) {
      if (!UUID_PATTERN.test(stored)) throw new DeviceIdentityError('The saved guest identity is invalid.')
      return stored
    }

    const created = crypto.randomUUID()
    storage.setItem(DEVICE_ID_KEY, created)
    if (storage.getItem(DEVICE_ID_KEY) !== created) throw new DeviceIdentityError('The guest identity could not be saved.')
    return created
  } catch (error) {
    if (error instanceof DeviceIdentityError) throw error
    throw new DeviceIdentityError('Browser storage is unavailable.')
  }
}
