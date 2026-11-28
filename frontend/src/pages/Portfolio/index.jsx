import {
  Alert,
  AlertTitle,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import CurrencyText from '../../components/common/CurrencyText';
import PortfolioUpload from '../../components/PortfolioUpload';
import RankingSection from '../../components/RankingSection';
import RecommendationSection from '../../components/RecommendationSection';
import RiskSection from '../../components/RiskSection';
import SectorAllocation from '../../components/SectorAllocation';
import {
  calculateProfit,
  calculateRisk,
  savePortfolio,
} from '../../services/api';
import { calculateTotals } from '../../utils/portfolio';

function SummaryCard({ label, value, positive }) {
  const color = positive === undefined ? 'text.primary' : positive ? 'success.main' : 'error.main';
  return (
    <Paper sx={{ p: 2, flex: 1, minWidth: 160 }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h6" color={color}>
        <CurrencyText value={value} />
      </Typography>
    </Paper>
  );
}

export default function Portfolio() {
  const { t } = useTranslation();
  const location = useLocation();
  const [parsed, setParsed] = useState(null);
  const [holdings, setHoldings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [risk, setRisk] = useState(null);
  const [riskError, setRiskError] = useState(null);
  const [riskLoading, setRiskLoading] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [tab, setTab] = useState(0);
  const profitRequestId = useRef(0);
  const riskRequestId = useRef(0);

  useEffect(() => {
    const saved = location.state?.saved;
    if (!saved) return;
    setParsed({ holdings: saved.holdings ?? [], errors: [] });
    setHoldings(saved.results?.holdings ?? []);
    setRisk(saved.risk ?? null);
  }, [location.state]);

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    try {
      await savePortfolio({
        name: saveName,
        holdings: parsed.holdings,
        results: { holdings },
        risk,
      });
      setSaveOpen(false);
      setSaveName('');
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setSaving(false);
    }
  }

  function handleParsed(result) {
    profitRequestId.current += 1;
    riskRequestId.current += 1;
    setParsed(result);
    setHoldings([]);
    setApiError(null);
    setLoading(false);
    setRiskLoading(false);
    setRisk(null);
    setRiskError(null);
  }

  async function handleAnalyse() {
    const currentRequest = ++profitRequestId.current;
    setLoading(true);
    setApiError(null);
    setHoldings([]);
    try {
      const response = await calculateProfit(parsed.holdings);
      if (currentRequest === profitRequestId.current) {
        setHoldings(response.holdings ?? []);
      }
    } catch (error) {
      if (currentRequest === profitRequestId.current) {
        setApiError(error.message);
      }
    } finally {
      if (currentRequest === profitRequestId.current) {
        setLoading(false);
      }
    }
  }

  async function handleRisk() {
    const currentRequest = ++riskRequestId.current;
    setRiskLoading(true);
    setRiskError(null);
    setRisk(null);
    try {
      const response = await calculateRisk(parsed.holdings);
      if (currentRequest === riskRequestId.current) setRisk(response);
    } catch (error) {
      if (currentRequest === riskRequestId.current) setRiskError(error.message);
    } finally {
      if (currentRequest === riskRequestId.current) setRiskLoading(false);
    }
  }

  const successful = holdings.filter((holding) => !holding.error);
  const failed = holdings.filter((holding) => holding.error);
  const totals = calculateTotals(successful);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h4" component="h2" gutterBottom>
          {t('portfolio.title')}
        </Typography>
        <PortfolioUpload onParsed={handleParsed} />
        {parsed?.holdings?.length > 0 && (
          <Box sx={{ display: 'flex', gap: 2, mt: 2, flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              onClick={handleAnalyse}
              disabled={loading}
            >
              {t('portfolio.analyse')}
            </Button>
            <Button variant="outlined" onClick={() => setSaveOpen(true)}>
              {t('saved.save')}
            </Button>
          </Box>
        )}
      </Paper>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {parsed?.errors?.length > 0 && (
          <Alert severity="warning">
            <AlertTitle>{t('errors.validationTitle')}</AlertTitle>
            {parsed.errors.map((error, index) => (
              <Typography key={`${error.row}-${index}`} variant="body2">
                {error.row > 0 ? `${t('errors.row')} ${error.row}: ` : ''}
                {error.messages
                  .map((message) => t(`errors.${message}`, error.params ?? {}))
                  .join(' ')}
              </Typography>
            ))}
          </Alert>
        )}
        {loading && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <CircularProgress size={24} />
            <Typography>{t('portfolio.analysing')}</Typography>
          </Box>
        )}
        {apiError && <Alert severity="error">{apiError}</Alert>}
        {failed.length > 0 && (
          <Alert severity="warning">
            <AlertTitle>{t('errors.processingTitle')}</AlertTitle>
            {failed.map((holding) => (
              <Typography key={holding.symbol} variant="body2">
                {holding.symbol}: {holding.error}
              </Typography>
            ))}
          </Alert>
        )}
      </Box>

      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs
          value={tab}
          onChange={(event, value) => setTab(value)}
          aria-label={t('portfolio.tabsLabel')}
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab
            id="portfolio-tab-0"
            aria-controls="portfolio-panel-0"
            label={t('tabs.overview')}
          />
          <Tab
            id="portfolio-tab-1"
            aria-controls="portfolio-panel-1"
            label={t('tabs.sectors')}
          />
          <Tab
            id="portfolio-tab-2"
            aria-controls="portfolio-panel-2"
            label={t('tabs.risk')}
          />
          <Tab
            id="portfolio-tab-3"
            aria-controls="portfolio-panel-3"
            label={t('tabs.insights')}
          />
        </Tabs>
      </Box>

      {tab === 0 && (
        <Box
          role="tabpanel"
          id="portfolio-panel-0"
          aria-labelledby="portfolio-tab-0"
          sx={{ display: 'flex', flexDirection: 'column', gap: 3, mt: 2 }}
        >
      {successful.length > 0 && (
        <>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <SummaryCard label={t('totals.invested')} value={totals.invested} />
            <SummaryCard label={t('totals.current')} value={totals.current} />
            <SummaryCard
              label={t('totals.dividends')}
              value={totals.dividends}
              positive={totals.dividends >= 0}
            />
            <SummaryCard
              label={t('totals.profitLoss')}
              value={totals.profitLoss}
              positive={totals.profitLoss >= 0}
            />
          </Box>

          <Paper sx={{ p: 3, overflowX: 'auto' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('table.symbol')}</TableCell>
                  <TableCell align="right">{t('table.quantity')}</TableCell>
                  <TableCell align="right">
                    {t('table.purchaseTotal')}
                  </TableCell>
                  <TableCell align="right">{t('table.currentValue')}</TableCell>
                  <TableCell align="right">{t('table.dividends')}</TableCell>
                  <TableCell align="right">{t('table.difference')}</TableCell>
                  <TableCell align="right">{t('table.balance')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {successful.map((holding, index) => (
                  <TableRow key={`${holding.symbol}-${index}`}>
                    <TableCell>{holding.symbol}</TableCell>
                    <TableCell align="right">{holding.amount}</TableCell>
                    <TableCell align="right">
                      <CurrencyText
                        value={holding.purchase_total}
                        currency={holding.currency}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <CurrencyText
                        value={holding.current_value}
                        currency={holding.currency}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <CurrencyText
                        value={holding.total_dividends}
                        currency={holding.currency}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <CurrencyText
                        value={holding.value_difference}
                        currency={holding.currency}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <CurrencyText
                        value={holding.balance}
                        currency={holding.currency}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </>
      )}
        </Box>
      )}

      {tab === 1 && (
        <Box
          role="tabpanel"
          id="portfolio-panel-1"
          aria-labelledby="portfolio-tab-1"
          sx={{ mt: 2 }}
        >
          <SectorAllocation holdings={holdings} partial={failed.length > 0} />
        </Box>
      )}

      {tab === 2 && (
        <Box
          role="tabpanel"
          id="portfolio-panel-2"
          aria-labelledby="portfolio-tab-2"
          sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}
        >
          <Button
            variant="contained"
            onClick={handleRisk}
            disabled={riskLoading || !parsed?.holdings?.length}
          >
            {t('risk.analyse')}
          </Button>
          <RiskSection risk={risk} error={riskError} loading={riskLoading} />
        </Box>
      )}

      {tab === 3 && (
        <Box
          role="tabpanel"
          id="portfolio-panel-3"
          aria-labelledby="portfolio-tab-3"
          sx={{ display: 'flex', flexDirection: 'column', gap: 3, mt: 2 }}
        >
          <RankingSection holdings={successful} />
          <RecommendationSection holdings={successful} />
        </Box>
      )}

      <Dialog open={saveOpen} onClose={() => setSaveOpen(false)}>
        <DialogTitle>{t('saved.saveTitle')}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            label={t('saved.name')}
            value={saveName}
            onChange={(event) => setSaveName(event.target.value)}
            fullWidth
            sx={{ mt: 1 }}
          />
          {saveError && <Alert severity="error" sx={{ mt: 2 }}>{saveError}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSaveOpen(false)}>{t('common.cancel')}</Button>
          <Button
            onClick={handleSave}
            variant="contained"
            disabled={saving || !saveName.trim()}
          >
            {t('saved.save')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
