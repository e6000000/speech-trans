export const customDarkTheme = {
    dark: true,
    colors: {
      primary: '#34A8E6',
      secondary: '#d01f3d',

      info: '#34a8e6',
      success: '#639E3C',
      warning: '#f2972d',
      error: '#d14b63',

      on_surface_tonal_success: '#99d56f',
      on_surface_tonal_error: '#ff8296',
    },
    variables: {
      link:"var(--v-theme-primary-lighten-2)"
    }
}

export const customLightTheme = {
    dark: false,
    colors: {
      primary: '#34A8E6',
      secondary: '#d01f3d',

      info: '#34a8e6',
      success: '#639E3C',
      warning: '#f2972d',
      error: '#d14b63',

      on_surface_tonal_success: '#306822',
      on_surface_tonal_error: '#950535',

      background: '#EEEEEE',
      surface: '#FAFAFA'
    },
    variables: {
      link:"var(--v-theme-primary-darken-1)"
    }
}
