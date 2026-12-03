import React from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { useNavigate, useRouteError } from 'react-router-dom';
import { useMuiTranslator } from './muiI18n';

export interface ErrorPageProps {
  homePath?: string;
  homeLabel?: string;
  notFoundText?: string;
  unexpectedText?: string;
}

export const ErrorPage: React.FC<ErrorPageProps> = ({
  homePath = '/',
  homeLabel,
  notFoundText,
  unexpectedText,
}) => {
  const navigate = useNavigate();
  const routeError = useRouteError() as any;
  const isNotFound = !routeError || routeError?.status === 404;
  const { mt } = useMuiTranslator();

  const resolvedNotFound =
    notFoundText || mt('sb_error_not_found', 'صفحه مورد نظر یافت نشد', 'Page not found');
  const resolvedUnexpected =
    unexpectedText || mt('sb_error_unexpected', 'خطای غیرمنتظره رخ داد', 'Unexpected error');
  const resolvedHome =
    homeLabel || mt('sb_error_home', 'بازگشت به صفحه اصلی', 'Home');

  return (
    <Box sx={{ py: 8, px: 2, textAlign: 'center' }}>
      <Stack spacing={2} sx={{ alignItems: 'center' }}>
        <Typography variant="h3" sx={{ fontWeight: 800 }}>
          {isNotFound ? '404' : routeError?.status || 'Error'}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {isNotFound
            ? resolvedNotFound
            : routeError?.message || routeError?.statusText || resolvedUnexpected}
        </Typography>
        <Button variant="contained" onClick={() => navigate(homePath)}>
          {resolvedHome}
        </Button>
      </Stack>
    </Box>
  );
};

export default ErrorPage;
