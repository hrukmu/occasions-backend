export const getEnv = (): 'development' | 'staging' | 'production' => {
  const backendUrl = process.env.NOVA_APP_UI_URL
  const stagingSubstrings = ['stg', 'staging']

  if (stagingSubstrings.some((substring) => backendUrl.includes(substring))) {
    return 'staging'
  } else if (backendUrl.includes('localhost')) {
    return 'development'
  } else {
    return 'production'
  }
}
