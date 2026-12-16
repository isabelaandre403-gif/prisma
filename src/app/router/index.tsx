import { createHashRouter } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { InicioPage } from '@/modules/dashboard/InicioPage'
import { BoasVindasPage } from '@/modules/dashboard/BoasVindasPage'
import { AcademiaPage } from '@/modules/academia/AcademiaPage'
import { QuadroPage } from '@/modules/academia/QuadroPage'
import { CalendarioPage } from '@/modules/calendario/CalendarioPage'
import { DiscoveryPage } from '@/modules/discovery/DiscoveryPage'
import { LaboratorioPage } from '@/modules/laboratorio/LaboratorioPage'
import { DiarioVisualPage } from '@/modules/diario-visual/DiarioVisualPage'
import { RepertorioPage } from '@/modules/repertorio/RepertorioPage'
import { PortfolioPage } from '@/modules/portfolio/PortfolioPage'
import { CarreiraPage } from '@/modules/carreira/CarreiraPage'
import { EvolucaoPage } from '@/modules/evolucao/EvolucaoPage'
import { ConfiguracoesPage } from '@/modules/configuracoes/ConfiguracoesPage'
import { NotFoundPage } from './NotFoundPage'
import { RouteError } from './RouteError'

/**
 * Rotas com hash (#/academia). Funcionam em qualquer hospedagem estática,
 * sem configurar o servidor, e combinam com o funcionamento offline da PWA.
 */
export const router = createHashRouter([
  {
    path: '/',
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <InicioPage /> },
      { path: 'boas-vindas', element: <BoasVindasPage /> },
      { path: 'quadro/*', element: <QuadroPage /> },
      { path: 'calendario', element: <CalendarioPage /> },
      { path: 'academia/*', element: <AcademiaPage /> },
      { path: 'discovery/*', element: <DiscoveryPage /> },
      { path: 'laboratorio/*', element: <LaboratorioPage /> },
      { path: 'diario/*', element: <DiarioVisualPage /> },
      { path: 'repertorio/*', element: <RepertorioPage /> },
      { path: 'portfolio/*', element: <PortfolioPage /> },
      { path: 'carreira/*', element: <CarreiraPage /> },
      { path: 'evolucao/*', element: <EvolucaoPage /> },
      { path: 'configuracoes', element: <ConfiguracoesPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
