import React from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { useNavigate, useRouteError } from 'react-router-dom';

export interface ErrorPageProps {
  homePath?: string;
  homeLabel?: string;
  notFoundText?: string;
  unexpectedText?: string;
}

export const ErrorPage: React.FC<ErrorPageProps> = ({
  homePath = '/',
  homeLabel = 'Home',
  notFoundText = 'Page not found',
  unexpectedText = 'Unexpected error',
}) => {
  const navigate = useNavigate();
  const routeError = useRouteError() as any;
  const isNotFound = !routeError || routeError?.status === 404;

  return (
    <Box sx={{ py: 8, px: 2, textAlign: 'center' }}>
      <Stack spacing={2} sx={{ alignItems: 'center' }}>
        <Typography variant="h3" sx={{ fontWeight: 800 }}>
          {isNotFound ? '404' : routeError?.status || 'Error'}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {isNotFound
            ? notFoundText
            : routeError?.message || routeError?.statusText || unexpectedText}
        </Typography>
        <Button variant="contained" onClick={() => navigate(homePath)}>
          {homeLabel}
        </Button>
      </Stack>
    </Box>
  );
};

export default ErrorPage;
