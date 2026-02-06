import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const ThemeContext = createContext(null);

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const THEMES = {
  soft_salmon: {
    name: 'Soft Salmon',
    primary: '#E5989B',
    secondary: '#F4C2C2',
    background: '#FFF5F5',
    accent: '#8A4F4F'
  },
  sky_blue: {
    name: 'Sky Blue',
    primary: '#A7C7E7',
    secondary: '#CFE2F3',
    background: '#F4F8FC',
    accent: '#4A6FA5'
  },
  lime_grass: {
    name: 'Lime Grass',
    primary: '#B7D3A8',
    secondary: '#DDEAD7',
    background: '#F6FBF4',
    accent: '#5F7F63'
  },
  neutral_grey: {
    name: 'Neutral Grey',
    primary: '#B0B7C3',
    secondary: '#D6DAE1',
    background: '#F7F8FA',
    accent: '#4B5563'
  }
};

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(() => {
    return localStorage.getItem('theme') || 'sky_blue';
  });
  const [darkMode, setDarkModeState] = useState(() => {
    return localStorage.getItem('darkMode') === 'true';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  const setTheme = async (newTheme) => {
    setThemeState(newTheme);
    try {
      const token = localStorage.getItem('token');
      if (token) {
        await axios.put(`${API}/users/me`, { theme: newTheme });
      }
    } catch (error) {
      console.error('Failed to save theme preference:', error);
    }
  };

  const setDarkMode = async (enabled) => {
    setDarkModeState(enabled);
    try {
      const token = localStorage.getItem('token');
      if (token) {
        await axios.put(`${API}/users/me`, { dark_mode: enabled });
      }
    } catch (error) {
      console.error('Failed to save dark mode preference:', error);
    }
  };

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  const loadUserPreferences = (user) => {
    if (user?.theme) {
      setThemeState(user.theme);
    }
    if (typeof user?.dark_mode === 'boolean') {
      setDarkModeState(user.dark_mode);
    }
  };

  return (
    <ThemeContext.Provider value={{
      theme,
      darkMode,
      themes: THEMES,
      setTheme,
      setDarkMode,
      toggleDarkMode,
      loadUserPreferences,
      currentTheme: THEMES[theme]
    }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
