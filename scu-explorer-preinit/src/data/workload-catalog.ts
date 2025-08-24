// Comprehensive workload catalog with dot-notation taxonomy
import { DotNotationWorkload, WorkloadHierarchy } from '../types/workload-types';

export const WORKLOAD_CATALOG: DotNotationWorkload[] = [
  // AI/ML Workloads
  {
    path: 'ai.training.llm.gpt4',
    label: 'GPT-4 Training',
    description: 'Large language model training with massive parameter counts and distributed GPU clusters',
    category: 'ai',
    subcategory: 'training',
    variant: 'llm',
    characteristics: {
      computeIntensive: true,
      memoryBound: true,
      ioIntensive: false,
      networkIntensive: true,
      gpuRequired: true,
      latencySensitive: false
    },
    efficiencyCoefficients: {
      cpu: 0.85,
      memory: 0.90,
      io: 0.30,
      network: 0.85,
      gpu: 0.95
    },
    benchmarkWeights: {
      cpu_efficiency: 0.85,
      mem_efficiency: 0.90,
      io_intensity: 0.25,
      resource_density: 0.95,
      instruction_efficiency: 0.95,
      parallel_ratio: 0.90,
      scaling_efficiency: 0.85,
      compute_intensity: 0.98
    },
    recommendedTopologies: ['fat_tree', 'dragonfly', 'bare_metal'],
    wemMultiplier: 0.92,
    sfMultiplier: 0.88,
    alternatives: ['ai.training.llm.bert', 'ai.training.llm.t5']
  },
  {
    path: 'ai.training.vision.resnet',
    label: 'ResNet Training',
    description: 'Computer vision model training with convolutional neural networks',
    category: 'ai',
    subcategory: 'training',
    variant: 'vision',
    characteristics: {
      computeIntensive: true,
      memoryBound: false,
      ioIntensive: true,
      networkIntensive: true,
      gpuRequired: true,
      latencySensitive: false
    },
    efficiencyCoefficients: {
      cpu: 0.80,
      memory: 0.75,
      io: 0.60,
      network: 0.70,
      gpu: 0.90
    },
    benchmarkWeights: {
      cpu_efficiency: 0.80,
      mem_efficiency: 0.75,
      io_intensity: 0.40,
      resource_density: 0.85,
      instruction_efficiency: 0.90,
      parallel_ratio: 0.85,
      scaling_efficiency: 0.80,
      compute_intensity: 0.90
    },
    recommendedTopologies: ['cluster_pg', 'fat_tree'],
    wemMultiplier: 0.88,
    sfMultiplier: 0.85
  },
  {
    path: 'ai.inference.realtime.chatbot',
    label: 'Chatbot Inference',
    description: 'Real-time conversational AI with low-latency response requirements',
    category: 'ai',
    subcategory: 'inference',
    variant: 'realtime',
    characteristics: {
      computeIntensive: false,
      memoryBound: true,
      ioIntensive: false,
      networkIntensive: true,
      gpuRequired: true,
      latencySensitive: true
    },
    efficiencyCoefficients: {
      cpu: 0.75,
      memory: 0.85,
      io: 0.20,
      network: 0.80,
      gpu: 0.70
    },
    benchmarkWeights: {
      cpu_efficiency: 0.75,
      mem_efficiency: 0.85,
      io_intensity: 0.20,
      resource_density: 0.70,
      instruction_efficiency: 0.85,
      parallel_ratio: 0.60,
      scaling_efficiency: 0.75,
      compute_intensity: 0.70
    },
    recommendedTopologies: ['flat', 'local_vm', 'edge'],
    wemMultiplier: 0.85,
    sfMultiplier: 0.78
  },
  {
    path: 'ai.inference.batch.recommendation',
    label: 'Recommendation Engine',
    description: 'Batch inference for personalized recommendations with feature extraction',
    category: 'ai',
    subcategory: 'inference',
    variant: 'batch',
    characteristics: {
      computeIntensive: false,
      memoryBound: true,
      ioIntensive: true,
      networkIntensive: false,
      gpuRequired: false,
      latencySensitive: false
    },
    efficiencyCoefficients: {
      cpu: 0.70,
      memory: 0.80,
      io: 0.70,
      network: 0.40,
      gpu: 0.30
    },
    benchmarkWeights: {
      cpu_efficiency: 0.70,
      mem_efficiency: 0.80,
      io_intensity: 0.60,
      resource_density: 0.65,
      instruction_efficiency: 0.75,
      parallel_ratio: 0.70,
      scaling_efficiency: 0.80,
      compute_intensity: 0.60
    },
    recommendedTopologies: ['distributed', 'cluster'],
    wemMultiplier: 0.82,
    sfMultiplier: 0.80
  },

  // HPC Workloads
  {
    path: 'hpc.simulation.cfd.openfoam',
    label: 'OpenFOAM CFD',
    description: 'Computational fluid dynamics simulation with MPI parallelization',
    category: 'hpc',
    subcategory: 'simulation',
    variant: 'cfd',
    characteristics: {
      computeIntensive: true,
      memoryBound: true,
      ioIntensive: true,
      networkIntensive: true,
      gpuRequired: false,
      latencySensitive: false
    },
    efficiencyCoefficients: {
      cpu: 0.95,
      memory: 0.90,
      io: 0.40,
      network: 0.85,
      gpu: 0.20
    },
    benchmarkWeights: {
      cpu_efficiency: 0.95,
      mem_efficiency: 0.90,
      io_intensity: 0.30,
      resource_density: 0.90,
      instruction_efficiency: 0.95,
      parallel_ratio: 0.95,
      scaling_efficiency: 0.85,
      compute_intensity: 0.95
    },
    recommendedTopologies: ['dragonfly', 'fat_tree', 'torus'],
    wemMultiplier: 0.94,
    sfMultiplier: 0.90
  },
  {
    path: 'hpc.simulation.molecular.gromacs',
    label: 'GROMACS MD',
    description: 'Molecular dynamics simulation for protein folding and drug discovery',
    category: 'hpc',
    subcategory: 'simulation',
    variant: 'molecular',
    characteristics: {
      computeIntensive: true,
      memoryBound: false,
      ioIntensive: false,
      networkIntensive: true,
      gpuRequired: true,
      latencySensitive: false
    },
    efficiencyCoefficients: {
      cpu: 0.90,
      memory: 0.75,
      io: 0.20,
      network: 0.80,
      gpu: 0.85
    },
    benchmarkWeights: {
      cpu_efficiency: 0.90,
      mem_efficiency: 0.80,
      io_intensity: 0.15,
      resource_density: 0.85,
      instruction_efficiency: 0.92,
      parallel_ratio: 0.90,
      scaling_efficiency: 0.82,
      compute_intensity: 0.92
    },
    recommendedTopologies: ['bare_metal', 'hypercube', 'fat_tree'],
    wemMultiplier: 0.91,
    sfMultiplier: 0.87
  },
  {
    path: 'hpc.weather.wrf',
    label: 'WRF Weather Model',
    description: 'Weather Research and Forecasting model with atmospheric simulations',
    category: 'hpc',
    subcategory: 'weather',
    variant: 'wrf',
    characteristics: {
      computeIntensive: true,
      memoryBound: true,
      ioIntensive: true,
      networkIntensive: true,
      gpuRequired: false,
      latencySensitive: true
    },
    efficiencyCoefficients: {
      cpu: 0.92,
      memory: 0.88,
      io: 0.50,
      network: 0.75,
      gpu: 0.30
    },
    benchmarkWeights: {
      cpu_efficiency: 0.92,
      mem_efficiency: 0.88,
      io_intensity: 0.40,
      resource_density: 0.88,
      instruction_efficiency: 0.93,
      parallel_ratio: 0.88,
      scaling_efficiency: 0.80,
      compute_intensity: 0.90
    },
    recommendedTopologies: ['mesh', 'torus', 'cluster_pg'],
    wemMultiplier: 0.90,
    sfMultiplier: 0.85
  },

  // ETL/Data Processing Workloads
  {
    path: 'etl.batch.spark.parquet',
    label: 'Spark Parquet ETL',
    description: 'Apache Spark batch processing with columnar storage optimization',
    category: 'etl',
    subcategory: 'batch',
    variant: 'spark',
    characteristics: {
      computeIntensive: false,
      memoryBound: true,
      ioIntensive: true,
      networkIntensive: true,
      gpuRequired: false,
      latencySensitive: false
    },
    efficiencyCoefficients: {
      cpu: 0.65,
      memory: 0.85,
      io: 0.90,
      network: 0.70,
      gpu: 0.10
    },
    benchmarkWeights: {
      cpu_efficiency: 0.65,
      mem_efficiency: 0.85,
      io_intensity: 0.85,
      resource_density: 0.70,
      instruction_efficiency: 0.70,
      parallel_ratio: 0.75,
      scaling_efficiency: 0.80,
      compute_intensity: 0.55
    },
    recommendedTopologies: ['rail', 'distributed', 'cluster'],
    wemMultiplier: 0.78,
    sfMultiplier: 0.82
  },
  {
    path: 'etl.stream.kafka.avro',
    label: 'Kafka Stream Processing',
    description: 'Real-time stream processing with Apache Kafka and Avro serialization',
    category: 'etl',
    subcategory: 'stream',
    variant: 'kafka',
    characteristics: {
      computeIntensive: false,
      memoryBound: true,
      ioIntensive: true,
      networkIntensive: true,
      gpuRequired: false,
      latencySensitive: true
    },
    efficiencyCoefficients: {
      cpu: 0.60,
      memory: 0.80,
      io: 0.85,
      network: 0.85,
      gpu: 0.05
    },
    benchmarkWeights: {
      cpu_efficiency: 0.60,
      mem_efficiency: 0.80,
      io_intensity: 0.80,
      resource_density: 0.65,
      instruction_efficiency: 0.65,
      parallel_ratio: 0.70,
      scaling_efficiency: 0.85,
      compute_intensity: 0.50
    },
    recommendedTopologies: ['flat', 'mesh', 'distributed'],
    wemMultiplier: 0.75,
    sfMultiplier: 0.85
  },
  {
    path: 'etl.warehouse.snowflake',
    label: 'Snowflake Data Warehouse',
    description: 'Cloud data warehouse with columnar storage and MPP architecture',
    category: 'etl',
    subcategory: 'warehouse',
    variant: 'snowflake',
    characteristics: {
      computeIntensive: false,
      memoryBound: true,
      ioIntensive: true,
      networkIntensive: false,
      gpuRequired: false,
      latencySensitive: false
    },
    efficiencyCoefficients: {
      cpu: 0.70,
      memory: 0.90,
      io: 0.80,
      network: 0.50,
      gpu: 0.00
    },
    benchmarkWeights: {
      cpu_efficiency: 0.70,
      mem_efficiency: 0.90,
      io_intensity: 0.75,
      resource_density: 0.75,
      instruction_efficiency: 0.75,
      parallel_ratio: 0.80,
      scaling_efficiency: 0.85,
      compute_intensity: 0.60
    },
    recommendedTopologies: ['distributed', 'cluster', 'rail'],
    wemMultiplier: 0.80,
    sfMultiplier: 0.88
  },

  // Analytics Workloads
  {
    path: 'analytics.realtime.clickstream',
    label: 'Clickstream Analytics',
    description: 'Real-time web analytics with session reconstruction and user tracking',
    category: 'analytics',
    subcategory: 'realtime',
    variant: 'clickstream',
    characteristics: {
      computeIntensive: false,
      memoryBound: true,
      ioIntensive: true,
      networkIntensive: true,
      gpuRequired: false,
      latencySensitive: true
    },
    efficiencyCoefficients: {
      cpu: 0.65,
      memory: 0.75,
      io: 0.70,
      network: 0.80,
      gpu: 0.00
    },
    benchmarkWeights: {
      cpu_efficiency: 0.65,
      mem_efficiency: 0.75,
      io_intensity: 0.65,
      resource_density: 0.60,
      instruction_efficiency: 0.70,
      parallel_ratio: 0.65,
      scaling_efficiency: 0.80,
      compute_intensity: 0.55
    },
    recommendedTopologies: ['flat', 'edge', 'distributed'],
    wemMultiplier: 0.77,
    sfMultiplier: 0.80
  },
  {
    path: 'analytics.batch.tableau',
    label: 'Tableau Analytics',
    description: 'Business intelligence and data visualization with in-memory processing',
    category: 'analytics',
    subcategory: 'batch',
    variant: 'tableau',
    characteristics: {
      computeIntensive: false,
      memoryBound: true,
      ioIntensive: true,
      networkIntensive: false,
      gpuRequired: false,
      latencySensitive: false
    },
    efficiencyCoefficients: {
      cpu: 0.60,
      memory: 0.85,
      io: 0.65,
      network: 0.40,
      gpu: 0.10
    },
    benchmarkWeights: {
      cpu_efficiency: 0.60,
      mem_efficiency: 0.85,
      io_intensity: 0.60,
      resource_density: 0.65,
      instruction_efficiency: 0.65,
      parallel_ratio: 0.60,
      scaling_efficiency: 0.70,
      compute_intensity: 0.50
    },
    recommendedTopologies: ['local_vm', 'cluster', 'mesh'],
    wemMultiplier: 0.75,
    sfMultiplier: 0.75
  },

  // Web Services
  {
    path: 'web.api.rest.microservice',
    label: 'REST Microservice',
    description: 'RESTful API microservice with JSON payloads and stateless architecture',
    category: 'web',
    subcategory: 'api',
    variant: 'rest',
    characteristics: {
      computeIntensive: false,
      memoryBound: false,
      ioIntensive: false,
      networkIntensive: true,
      gpuRequired: false,
      latencySensitive: true
    },
    efficiencyCoefficients: {
      cpu: 0.60,
      memory: 0.65,
      io: 0.40,
      network: 0.85,
      gpu: 0.00
    },
    benchmarkWeights: {
      cpu_efficiency: 0.60,
      mem_efficiency: 0.65,
      io_intensity: 0.50,
      resource_density: 0.55,
      instruction_efficiency: 0.65,
      parallel_ratio: 0.50,
      scaling_efficiency: 0.90,
      compute_intensity: 0.45
    },
    recommendedTopologies: ['flat', 'edge', 'distributed'],
    wemMultiplier: 0.72,
    sfMultiplier: 0.85
  },
  {
    path: 'web.frontend.react.spa',
    label: 'React SPA',
    description: 'Single-page application with server-side rendering and CDN distribution',
    category: 'web',
    subcategory: 'frontend',
    variant: 'react',
    characteristics: {
      computeIntensive: false,
      memoryBound: false,
      ioIntensive: true,
      networkIntensive: true,
      gpuRequired: false,
      latencySensitive: true
    },
    efficiencyCoefficients: {
      cpu: 0.55,
      memory: 0.60,
      io: 0.70,
      network: 0.90,
      gpu: 0.00
    },
    benchmarkWeights: {
      cpu_efficiency: 0.55,
      mem_efficiency: 0.60,
      io_intensity: 0.65,
      resource_density: 0.50,
      instruction_efficiency: 0.60,
      parallel_ratio: 0.45,
      scaling_efficiency: 0.95,
      compute_intensity: 0.40
    },
    recommendedTopologies: ['edge', 'flat', 'distributed'],
    wemMultiplier: 0.70,
    sfMultiplier: 0.90
  },

  // Database Workloads
  {
    path: 'database.oltp.postgres',
    label: 'PostgreSQL OLTP',
    description: 'Transactional database with ACID compliance and high concurrency',
    category: 'database',
    subcategory: 'oltp',
    variant: 'postgres',
    characteristics: {
      computeIntensive: false,
      memoryBound: true,
      ioIntensive: true,
      networkIntensive: false,
      gpuRequired: false,
      latencySensitive: true
    },
    efficiencyCoefficients: {
      cpu: 0.75,
      memory: 0.90,
      io: 0.85,
      network: 0.50,
      gpu: 0.00
    },
    benchmarkWeights: {
      cpu_efficiency: 0.75,
      mem_efficiency: 0.90,
      io_intensity: 0.85,
      resource_density: 0.80,
      instruction_efficiency: 0.80,
      parallel_ratio: 0.60,
      scaling_efficiency: 0.70,
      compute_intensity: 0.65
    },
    recommendedTopologies: ['bare_metal', 'local_vm', 'cluster_pg'],
    wemMultiplier: 0.82,
    sfMultiplier: 0.75
  },
  {
    path: 'database.olap.clickhouse',
    label: 'ClickHouse OLAP',
    description: 'Columnar database for real-time analytics with high compression',
    category: 'database',
    subcategory: 'olap',
    variant: 'clickhouse',
    characteristics: {
      computeIntensive: true,
      memoryBound: true,
      ioIntensive: true,
      networkIntensive: false,
      gpuRequired: false,
      latencySensitive: false
    },
    efficiencyCoefficients: {
      cpu: 0.80,
      memory: 0.85,
      io: 0.90,
      network: 0.40,
      gpu: 0.00
    },
    benchmarkWeights: {
      cpu_efficiency: 0.80,
      mem_efficiency: 0.85,
      io_intensity: 0.80,
      resource_density: 0.75,
      instruction_efficiency: 0.85,
      parallel_ratio: 0.75,
      scaling_efficiency: 0.80,
      compute_intensity: 0.75
    },
    recommendedTopologies: ['distributed', 'cluster', 'rail'],
    wemMultiplier: 0.85,
    sfMultiplier: 0.82
  },
  {
    path: 'database.nosql.mongodb',
    label: 'MongoDB NoSQL',
    description: 'Document database with flexible schema and horizontal scaling',
    category: 'database',
    subcategory: 'nosql',
    variant: 'mongodb',
    characteristics: {
      computeIntensive: false,
      memoryBound: true,
      ioIntensive: true,
      networkIntensive: true,
      gpuRequired: false,
      latencySensitive: true
    },
    efficiencyCoefficients: {
      cpu: 0.70,
      memory: 0.85,
      io: 0.80,
      network: 0.70,
      gpu: 0.00
    },
    benchmarkWeights: {
      cpu_efficiency: 0.70,
      mem_efficiency: 0.85,
      io_intensity: 0.75,
      resource_density: 0.70,
      instruction_efficiency: 0.75,
      parallel_ratio: 0.65,
      scaling_efficiency: 0.85,
      compute_intensity: 0.60
    },
    recommendedTopologies: ['distributed', 'cluster', 'mesh'],
    wemMultiplier: 0.80,
    sfMultiplier: 0.85
  },

  // Edge Computing
  {
    path: 'edge.iot.sensor.mqtt',
    label: 'IoT MQTT Gateway',
    description: 'Edge gateway for IoT sensors with MQTT protocol and local processing',
    category: 'edge',
    subcategory: 'iot',
    variant: 'sensor',
    characteristics: {
      computeIntensive: false,
      memoryBound: false,
      ioIntensive: true,
      networkIntensive: true,
      gpuRequired: false,
      latencySensitive: true
    },
    efficiencyCoefficients: {
      cpu: 0.50,
      memory: 0.55,
      io: 0.75,
      network: 0.80,
      gpu: 0.00
    },
    benchmarkWeights: {
      cpu_efficiency: 0.50,
      mem_efficiency: 0.55,
      io_intensity: 0.70,
      resource_density: 0.45,
      instruction_efficiency: 0.55,
      parallel_ratio: 0.40,
      scaling_efficiency: 0.60,
      compute_intensity: 0.35
    },
    recommendedTopologies: ['edge', 'flat', 'mesh'],
    wemMultiplier: 0.65,
    sfMultiplier: 0.70
  },
  {
    path: 'edge.video.analytics.opencv',
    label: 'Edge Video Analytics',
    description: 'Real-time video processing at the edge with OpenCV and AI inference',
    category: 'edge',
    subcategory: 'video',
    variant: 'analytics',
    characteristics: {
      computeIntensive: true,
      memoryBound: true,
      ioIntensive: true,
      networkIntensive: false,
      gpuRequired: true,
      latencySensitive: true
    },
    efficiencyCoefficients: {
      cpu: 0.70,
      memory: 0.75,
      io: 0.65,
      network: 0.40,
      gpu: 0.80
    },
    benchmarkWeights: {
      cpu_efficiency: 0.70,
      mem_efficiency: 0.75,
      io_intensity: 0.60,
      resource_density: 0.65,
      instruction_efficiency: 0.75,
      parallel_ratio: 0.70,
      scaling_efficiency: 0.65,
      compute_intensity: 0.80
    },
    recommendedTopologies: ['edge', 'local_vm', 'flat'],
    wemMultiplier: 0.78,
    sfMultiplier: 0.72
  },

  // Blockchain
  {
    path: 'blockchain.node.ethereum.validator',
    label: 'Ethereum Validator',
    description: 'Ethereum 2.0 validator node with proof-of-stake consensus',
    category: 'blockchain',
    subcategory: 'node',
    variant: 'ethereum',
    characteristics: {
      computeIntensive: false,
      memoryBound: true,
      ioIntensive: true,
      networkIntensive: true,
      gpuRequired: false,
      latencySensitive: true
    },
    efficiencyCoefficients: {
      cpu: 0.65,
      memory: 0.80,
      io: 0.75,
      network: 0.85,
      gpu: 0.00
    },
    benchmarkWeights: {
      cpu_efficiency: 0.65,
      mem_efficiency: 0.80,
      io_intensity: 0.70,
      resource_density: 0.60,
      instruction_efficiency: 0.70,
      parallel_ratio: 0.55,
      scaling_efficiency: 0.65,
      compute_intensity: 0.55
    },
    recommendedTopologies: ['bare_metal', 'local_vm', 'distributed'],
    wemMultiplier: 0.75,
    sfMultiplier: 0.70
  }
];

// Build hierarchical structure for UI navigation
export const WORKLOAD_HIERARCHY: WorkloadHierarchy = {
  ai: {
    label: 'Artificial Intelligence',
    icon: '🤖',
    description: 'Machine learning and AI workloads',
    subcategories: {
      training: {
        label: 'Training',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('ai.training.'))
      },
      inference: {
        label: 'Inference',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('ai.inference.'))
      }
    }
  },
  hpc: {
    label: 'High Performance Computing',
    icon: '⚡',
    description: 'Scientific and engineering simulations',
    subcategories: {
      simulation: {
        label: 'Simulations',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('hpc.simulation.'))
      },
      weather: {
        label: 'Weather Modeling',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('hpc.weather.'))
      }
    }
  },
  etl: {
    label: 'ETL & Data Processing',
    icon: '📊',
    description: 'Data extraction, transformation, and loading',
    subcategories: {
      batch: {
        label: 'Batch Processing',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('etl.batch.'))
      },
      stream: {
        label: 'Stream Processing',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('etl.stream.'))
      },
      warehouse: {
        label: 'Data Warehouse',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('etl.warehouse.'))
      }
    }
  },
  analytics: {
    label: 'Analytics',
    icon: '📈',
    description: 'Data analysis and business intelligence',
    subcategories: {
      realtime: {
        label: 'Real-time Analytics',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('analytics.realtime.'))
      },
      batch: {
        label: 'Batch Analytics',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('analytics.batch.'))
      }
    }
  },
  web: {
    label: 'Web Services',
    icon: '🌐',
    description: 'Web applications and services',
    subcategories: {
      api: {
        label: 'APIs',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('web.api.'))
      },
      frontend: {
        label: 'Frontend',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('web.frontend.'))
      }
    }
  },
  database: {
    label: 'Database Systems',
    icon: '🗄️',
    description: 'Database engines and storage',
    subcategories: {
      oltp: {
        label: 'OLTP',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('database.oltp.'))
      },
      olap: {
        label: 'OLAP',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('database.olap.'))
      },
      nosql: {
        label: 'NoSQL',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('database.nosql.'))
      }
    }
  },
  edge: {
    label: 'Edge Computing',
    icon: '📡',
    description: 'Edge and IoT workloads',
    subcategories: {
      iot: {
        label: 'IoT',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('edge.iot.'))
      },
      video: {
        label: 'Video Processing',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('edge.video.'))
      }
    }
  },
  blockchain: {
    label: 'Blockchain',
    icon: '🔗',
    description: 'Distributed ledger and cryptocurrency',
    subcategories: {
      node: {
        label: 'Node Operations',
        workloads: WORKLOAD_CATALOG.filter(w => w.path.startsWith('blockchain.node.'))
      }
    }
  }
};

// Helper function to find workload by path
export const findWorkloadByPath = (path: string): DotNotationWorkload | undefined => {
  return WORKLOAD_CATALOG.find(w => w.path === path);
};

// Helper function to search workloads
export const searchWorkloads = (query: string): DotNotationWorkload[] => {
  const lowerQuery = query.toLowerCase();
  return WORKLOAD_CATALOG.filter(w => 
    w.path.toLowerCase().includes(lowerQuery) ||
    w.label.toLowerCase().includes(lowerQuery) ||
    w.description.toLowerCase().includes(lowerQuery) ||
    w.category.toLowerCase().includes(lowerQuery)
  );
};

// Get workloads by category
export const getWorkloadsByCategory = (category: string): DotNotationWorkload[] => {
  return WORKLOAD_CATALOG.filter(w => w.category === category);
};

// Get recommended workloads for a topology
export const getWorkloadsForTopology = (topology: string): DotNotationWorkload[] => {
  return WORKLOAD_CATALOG.filter(w => w.recommendedTopologies.includes(topology));
};