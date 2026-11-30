import { Box, Button, ButtonGroup } from '@mui/material';
import { useTranslation } from 'react-i18next';
import CurrencyTicker from '../CurrencyTicker';

export default function Header() {
  const { t, i18n } = useTranslation();

  return (
    <Box component="header" sx={{ bgcolor: 'primary.main', color: 'white', py: 1 }}>
      <Box sx={{ maxWidth: 1100, mx: 'auto', px: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1 }}>
          <ButtonGroup
            size="small"
            aria-label={t('language.label')}
            sx={{ '& .MuiButton-root': { color: 'white', borderColor: 'white' } }}
          >
            <Button
              variant={
                i18n.language.startsWith('en') ? 'contained' : 'outlined'
              }
              onClick={() => i18n.changeLanguage('en')}
            >
              {t('language.en')}
            </Button>
            <Button
              variant={
                i18n.language.startsWith('pt') ? 'contained' : 'outlined'
              }
              onClick={() => i18n.changeLanguage('pt')}
            >
              {t('language.pt')}
            </Button>
          </ButtonGroup>
        </Box>
        <CurrencyTicker />
      </Box>
    </Box>
  );
}
