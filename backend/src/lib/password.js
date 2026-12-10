import bcrypt from 'bcrypt'

const ROUNDS = 12

// Used so that "unknown user" takes as long as "wrong password".
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', ROUNDS)

export const hashPassword = (plain) => bcrypt.hash(plain, ROUNDS)
export const verifyPassword = (plain, hash) => bcrypt.compare(plain, hash)
export const burnTime = (plain) => bcrypt.compare(plain, DUMMY_HASH)
